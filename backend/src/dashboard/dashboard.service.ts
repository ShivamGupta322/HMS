import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { RangeWithPrevious, eachDay, toIsoDay } from '../common/utils/date-range';
import { percentChange, percentOf } from '../common/utils/percent-change';
import { PrismaService } from '../prisma/prisma.service';
import { classifyNewVsOld, PatientStatsResult, PatientVisit } from './patient-stats.logic';
import { SummaryCache } from './summary-cache';
import {
  GenderSplitResponse,
  SummaryResponse,
  TopDepartmentsResponse,
} from './dto/dashboard.responses';

/**
 * All dashboard numbers for one hospital. Every query below filters on
 * `hospital_id = ${hospitalId}`, and hospitalId always comes from the JWT
 * (see CurrentUser). Raw SQL is used for the aggregates so the work happens
 * in Postgres, using the (hospital_id, date) indexes.
 *
 * Counting rules (documented in the README):
 *  - Appointments: appointments whose scheduled time is in the range, any status.
 *  - Patients: distinct patients with an appointment in the range.
 *  - Doctors: headcount on the last day of the range (joined on or before it).
 *  - Transactions: sum of PAID transactions created in the range.
 */
@Injectable()
export class DashboardService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cache: SummaryCache<SummaryResponse>,
  ) {}

  async getSummary(hospitalId: string, range: RangeWithPrevious): Promise<SummaryResponse> {
    const cacheKey = this.cache.key(hospitalId, range.from, range.to);
    const cached = this.cache.get(cacheKey);
    if (cached) return cached;

    const cur = range;
    const prev = range.previous;

    const [apptTotals, apptDaily, txTotals, txDaily, doctors] = await Promise.all([
      this.prisma.$queryRaw<
        { cur_appts: bigint; prev_appts: bigint; cur_patients: bigint; prev_patients: bigint }[]
      >(Prisma.sql`
        SELECT
          COUNT(*) FILTER (WHERE scheduled_at >= ${cur.start} AND scheduled_at < ${cur.end})                     AS cur_appts,
          COUNT(*) FILTER (WHERE scheduled_at >= ${prev.start} AND scheduled_at < ${prev.end})                   AS prev_appts,
          COUNT(DISTINCT patient_id) FILTER (WHERE scheduled_at >= ${cur.start} AND scheduled_at < ${cur.end})   AS cur_patients,
          COUNT(DISTINCT patient_id) FILTER (WHERE scheduled_at >= ${prev.start} AND scheduled_at < ${prev.end}) AS prev_patients
        FROM appointments
        WHERE hospital_id = ${hospitalId}
          AND scheduled_at >= ${prev.start} AND scheduled_at < ${cur.end}
      `),
      this.prisma.$queryRaw<{ day: string; appts: bigint; patients: bigint }[]>(Prisma.sql`
        SELECT to_char(date_trunc('day', scheduled_at), 'YYYY-MM-DD') AS day,
               COUNT(*) AS appts,
               COUNT(DISTINCT patient_id) AS patients
        FROM appointments
        WHERE hospital_id = ${hospitalId}
          AND scheduled_at >= ${cur.start} AND scheduled_at < ${cur.end}
        GROUP BY 1
      `),
      this.prisma.$queryRaw<{ cur_total: Prisma.Decimal | null; prev_total: Prisma.Decimal | null }[]>(Prisma.sql`
        SELECT
          SUM(amount) FILTER (WHERE created_at >= ${cur.start} AND created_at < ${cur.end})   AS cur_total,
          SUM(amount) FILTER (WHERE created_at >= ${prev.start} AND created_at < ${prev.end}) AS prev_total
        FROM transactions
        WHERE hospital_id = ${hospitalId}
          AND status = 'PAID'
          AND created_at >= ${prev.start} AND created_at < ${cur.end}
      `),
      this.prisma.$queryRaw<{ day: string; total: Prisma.Decimal }[]>(Prisma.sql`
        SELECT to_char(date_trunc('day', created_at), 'YYYY-MM-DD') AS day, SUM(amount) AS total
        FROM transactions
        WHERE hospital_id = ${hospitalId}
          AND status = 'PAID'
          AND created_at >= ${cur.start} AND created_at < ${cur.end}
        GROUP BY 1
      `),
      this.prisma.doctor.findMany({
        where: { hospitalId, joinedAt: { lt: cur.end } },
        select: { joinedAt: true },
      }),
    ]);

    const days = eachDay(cur);
    const a = apptTotals[0];
    const apptByDay = new Map(apptDaily.map((r) => [r.day, r]));
    const txByDay = new Map(txDaily.map((r) => [r.day, Number(r.total)]));
    const joinDays = doctors.map((d) => toIsoDay(d.joinedAt));

    const curPatients = Number(a?.cur_patients ?? 0);
    const prevPatients = Number(a?.prev_patients ?? 0);
    const curAppts = Number(a?.cur_appts ?? 0);
    const prevAppts = Number(a?.prev_appts ?? 0);
    const curDoctors = doctors.length;
    const prevDoctors = doctors.filter((d) => d.joinedAt < prev.end).length;
    const curTx = round2(Number(txTotals[0]?.cur_total ?? 0));
    const prevTx = round2(Number(txTotals[0]?.prev_total ?? 0));

    const result: SummaryResponse = {
      range: { from: cur.from, to: cur.to, days: cur.days },
      previousRange: { from: prev.from, to: prev.to, days: prev.days },
      patients: metric(curPatients, prevPatients, days.map((d) => Number(apptByDay.get(d)?.patients ?? 0))),
      appointments: metric(curAppts, prevAppts, days.map((d) => Number(apptByDay.get(d)?.appts ?? 0))),
      doctors: metric(curDoctors, prevDoctors, days.map((d) => joinDays.filter((j) => j <= d).length)),
      transactions: metric(curTx, prevTx, days.map((d) => round2(txByDay.get(d) ?? 0))),
    };

    this.cache.set(cacheKey, result);
    return result;
  }

  async getPatientStats(hospitalId: string, range: RangeWithPrevious): Promise<PatientStatsResult & { range: { from: string; to: string } }> {
    // One row per (patient, day) seen in the range, with that patient's first
    // appointment day across all time at this hospital.
    const rows = await this.prisma.$queryRaw<{ patient_id: string; day: string; first_day: string }[]>(Prisma.sql`
      WITH visits AS (
        SELECT DISTINCT patient_id, to_char(date_trunc('day', scheduled_at), 'YYYY-MM-DD') AS day
        FROM appointments
        WHERE hospital_id = ${hospitalId}
          AND scheduled_at >= ${range.start} AND scheduled_at < ${range.end}
      ),
      firsts AS (
        SELECT patient_id, to_char(date_trunc('day', MIN(scheduled_at)), 'YYYY-MM-DD') AS first_day
        FROM appointments
        WHERE hospital_id = ${hospitalId}
          AND patient_id IN (SELECT patient_id FROM visits)
        GROUP BY patient_id
      )
      SELECT v.patient_id, v.day, f.first_day
      FROM visits v
      JOIN firsts f ON f.patient_id = v.patient_id
    `);

    const visits: PatientVisit[] = rows.map((r) => ({ patientId: r.patient_id, day: r.day, firstDay: r.first_day }));
    return { range: { from: range.from, to: range.to }, ...classifyNewVsOld(visits, eachDay(range)) };
  }

  async getGenderSplit(hospitalId: string, range: RangeWithPrevious): Promise<GenderSplitResponse> {
    const prev = range.previous;
    // Distinct patients seen in each period, split by gender.
    const rows = await this.prisma.$queryRaw<{ gender: 'MALE' | 'FEMALE'; cur: bigint; prev: bigint }[]>(Prisma.sql`
      SELECT p.gender::text AS gender,
             COUNT(DISTINCT a.patient_id) FILTER (WHERE a.scheduled_at >= ${range.start} AND a.scheduled_at < ${range.end}) AS cur,
             COUNT(DISTINCT a.patient_id) FILTER (WHERE a.scheduled_at >= ${prev.start} AND a.scheduled_at < ${prev.end}) AS prev
      FROM appointments a
      JOIN patients p ON p.id = a.patient_id
      WHERE a.hospital_id = ${hospitalId}
        AND p.hospital_id = ${hospitalId}
        AND a.scheduled_at >= ${prev.start} AND a.scheduled_at < ${range.end}
      GROUP BY p.gender
    `);

    const get = (g: 'MALE' | 'FEMALE') => rows.find((r) => r.gender === g);
    const male = Number(get('MALE')?.cur ?? 0);
    const female = Number(get('FEMALE')?.cur ?? 0);
    const malePrev = Number(get('MALE')?.prev ?? 0);
    const femalePrev = Number(get('FEMALE')?.prev ?? 0);
    const total = male + female;
    const malePct = percentOf(male, total);
    // Derive female from male so the two always add up to exactly 100.
    const femalePct = total === 0 ? 0 : Math.round((100 - malePct) * 10) / 10;

    return {
      range: { from: range.from, to: range.to },
      total,
      male: { count: male, percentage: malePct, previous: malePrev, changePct: percentChange(male, malePrev) },
      female: { count: female, percentage: femalePct, previous: femalePrev, changePct: percentChange(female, femalePrev) },
    };
  }

  async getTopDepartments(hospitalId: string, range: RangeWithPrevious, limit: number): Promise<TopDepartmentsResponse> {
    const prev = range.previous;
    const [departments, apptCounts, revenue] = await Promise.all([
      this.prisma.department.findMany({ where: { hospitalId }, select: { id: true, name: true } }),
      this.prisma.$queryRaw<{ department_id: string; cur: bigint; prev: bigint }[]>(Prisma.sql`
        SELECT department_id,
               COUNT(*) FILTER (WHERE scheduled_at >= ${range.start} AND scheduled_at < ${range.end}) AS cur,
               COUNT(*) FILTER (WHERE scheduled_at >= ${prev.start} AND scheduled_at < ${prev.end}) AS prev
        FROM appointments
        WHERE hospital_id = ${hospitalId}
          AND scheduled_at >= ${prev.start} AND scheduled_at < ${range.end}
        GROUP BY department_id
      `),
      // Revenue = PAID transactions created in the range, attributed to the
      // department of the appointment they belong to.
      this.prisma.$queryRaw<{ department_id: string; revenue: Prisma.Decimal }[]>(Prisma.sql`
        SELECT a.department_id, SUM(t.amount) AS revenue
        FROM transactions t
        JOIN appointments a ON a.id = t.appointment_id
        WHERE t.hospital_id = ${hospitalId}
          AND a.hospital_id = ${hospitalId}
          AND t.status = 'PAID'
          AND t.created_at >= ${range.start} AND t.created_at < ${range.end}
        GROUP BY a.department_id
      `),
    ]);

    const countBy = new Map(apptCounts.map((r) => [r.department_id, r]));
    const revenueBy = new Map(revenue.map((r) => [r.department_id, Number(r.revenue)]));

    const all = departments.map((d) => ({
      id: d.id,
      name: d.name,
      appointments: Number(countBy.get(d.id)?.cur ?? 0),
      revenue: round2(revenueBy.get(d.id) ?? 0),
    }));
    const totalAppointments = all.reduce((s, d) => s + d.appointments, 0);
    const totalRevenue = round2(all.reduce((s, d) => s + d.revenue, 0));
    const previousAppointments = apptCounts.reduce((s, r) => s + Number(r.prev), 0);

    const top = all
      .sort((x, y) => y.appointments - x.appointments || y.revenue - x.revenue || x.name.localeCompare(y.name))
      .slice(0, limit)
      .map((d) => ({ ...d, share: percentOf(d.appointments, totalAppointments) }));

    return {
      range: { from: range.from, to: range.to },
      totalAppointments,
      totalRevenue,
      previousPeriodAppointments: previousAppointments,
      appointmentsChangePct: percentChange(totalAppointments, previousAppointments),
      departments: top,
    };
  }
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function metric(value: number, previous: number, trend: number[]) {
  return { value, previous, changePct: percentChange(value, previous), trend };
}
