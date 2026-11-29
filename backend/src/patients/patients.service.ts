import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { Paginated, pageMeta } from '../common/dto/pagination-query.dto';
import { RangeWithPrevious } from '../common/utils/date-range';
import { PrismaService } from '../prisma/prisma.service';

export interface PatientRecord {
  id: string;
  code: string;
  name: string;
  gender: 'MALE' | 'FEMALE';
  lastVisit: Date;
  diagnosis: string | null;
  department: { id: string; name: string };
}

export interface PatientReportItem {
  id: string;
  type: string;
  fileUrl: string | null;
  createdAt: Date;
  patient: { id: string; name: string; code: string };
}

@Injectable()
export class PatientsService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Patient records: each patient seen in the range with their most recent
   * visit in that range (diagnosis + department of that visit).
   */
  async records(hospitalId: string, range: RangeWithPrevious, page: number, limit: number): Promise<Paginated<PatientRecord>> {
    const offset = (page - 1) * limit;
    const [rows, totals] = await Promise.all([
      this.prisma.$queryRaw<
        {
          id: string;
          code: string;
          name: string;
          gender: 'MALE' | 'FEMALE';
          last_visit: Date;
          diagnosis: string | null;
          department_id: string;
          department_name: string;
        }[]
      >(Prisma.sql`
        SELECT * FROM (
          SELECT DISTINCT ON (a.patient_id)
                 p.id, p.code, p.name, p.gender::text AS gender,
                 a.scheduled_at AS last_visit, a.diagnosis,
                 d.id AS department_id, d.name AS department_name
          FROM appointments a
          JOIN patients p    ON p.id = a.patient_id    AND p.hospital_id = ${hospitalId}
          JOIN departments d ON d.id = a.department_id AND d.hospital_id = ${hospitalId}
          WHERE a.hospital_id = ${hospitalId}
            AND a.scheduled_at >= ${range.start} AND a.scheduled_at < ${range.end}
          ORDER BY a.patient_id, a.scheduled_at DESC
        ) latest
        ORDER BY last_visit DESC, id
        LIMIT ${limit} OFFSET ${offset}
      `),
      this.prisma.$queryRaw<{ total: bigint }[]>(Prisma.sql`
        SELECT COUNT(DISTINCT patient_id) AS total
        FROM appointments
        WHERE hospital_id = ${hospitalId}
          AND scheduled_at >= ${range.start} AND scheduled_at < ${range.end}
      `),
    ]);

    return {
      data: rows.map((r) => ({
        id: r.id,
        code: r.code,
        name: r.name,
        gender: r.gender,
        lastVisit: r.last_visit,
        diagnosis: r.diagnosis,
        department: { id: r.department_id, name: r.department_name },
      })),
      meta: pageMeta(page, limit, Number(totals[0]?.total ?? 0)),
    };
  }

  /** Patient reports created in the range, newest first. */
  async reports(hospitalId: string, range: RangeWithPrevious, page: number, limit: number): Promise<Paginated<PatientReportItem>> {
    const where: Prisma.PatientReportWhereInput = {
      hospitalId,
      createdAt: { gte: range.start, lt: range.end },
    };
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.patientReport.findMany({
        where,
        include: { patient: { select: { id: true, name: true, code: true } } },
        orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.patientReport.count({ where }),
    ]);
    return {
      data: rows.map((r) => ({ id: r.id, type: r.type, fileUrl: r.fileUrl, createdAt: r.createdAt, patient: r.patient })),
      meta: pageMeta(page, limit, total),
    };
  }
}
