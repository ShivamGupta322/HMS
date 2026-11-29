import { Injectable, NotFoundException } from '@nestjs/common';
import { AppointmentStatus, Prisma } from '@prisma/client';
import { Paginated, pageMeta } from '../common/dto/pagination-query.dto';
import { RangeWithPrevious } from '../common/utils/date-range';
import { PrismaService } from '../prisma/prisma.service';
import { AppointmentDto } from './dto/appointments.dto';

const appointmentInclude = {
  patient: { select: { id: true, name: true, code: true, gender: true } },
  doctor: { select: { id: true, name: true, avatarUrl: true } },
  department: { select: { id: true, name: true } },
} satisfies Prisma.AppointmentInclude;

type AppointmentRow = Prisma.AppointmentGetPayload<{ include: typeof appointmentInclude }>;

function toDto(a: AppointmentRow): AppointmentDto {
  return {
    id: a.id,
    patient: a.patient,
    doctor: a.doctor,
    department: a.department,
    sessionType: a.sessionType,
    status: a.status,
    scheduledAt: a.scheduledAt,
    endsAt: a.endsAt,
    requestedAt: a.createdAt,
    diagnosis: a.diagnosis,
  };
}

@Injectable()
export class AppointmentsService {
  constructor(private readonly prisma: PrismaService) {}

  /** Latest appointments scheduled in the range, newest first. */
  async list(
    hospitalId: string,
    range: RangeWithPrevious,
    page: number,
    limit: number,
    status?: AppointmentStatus,
  ): Promise<Paginated<AppointmentDto>> {
    const where: Prisma.AppointmentWhereInput = {
      hospitalId,
      scheduledAt: { gte: range.start, lt: range.end },
      ...(status ? { status } : {}),
    };
    return this.paginate(where, { scheduledAt: 'desc' }, page, limit);
  }

  /**
   * Appointment requests: PENDING appointments that were requested (created)
   * inside the range, soonest slot first.
   */
  async requests(hospitalId: string, range: RangeWithPrevious, page: number, limit: number) {
    const where: Prisma.AppointmentWhereInput = {
      hospitalId,
      status: AppointmentStatus.PENDING,
      createdAt: { gte: range.start, lt: range.end },
    };
    return this.paginate(where, { scheduledAt: 'asc' }, page, limit);
  }

  /**
   * Looks the id up together with the caller's hospitalId. An id that belongs
   * to another hospital gives the same 404 as one that doesn't exist, so the
   * response doesn't even reveal that it exists.
   */
  async findOne(hospitalId: string, id: string): Promise<AppointmentDto> {
    const row = await this.prisma.appointment.findFirst({
      where: { id, hospitalId },
      include: appointmentInclude,
    });
    if (!row) throw new NotFoundException('Appointment not found');
    return toDto(row);
  }

  private async paginate(
    where: Prisma.AppointmentWhereInput,
    orderBy: Prisma.AppointmentOrderByWithRelationInput,
    page: number,
    limit: number,
  ): Promise<Paginated<AppointmentDto>> {
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.appointment.findMany({
        where,
        include: appointmentInclude,
        orderBy: [orderBy, { id: 'asc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.appointment.count({ where }),
    ]);
    return { data: rows.map(toDto), meta: pageMeta(page, limit, total) };
  }
}
