import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { Paginated, pageMeta } from '../common/dto/pagination-query.dto';
import { RangeWithPrevious } from '../common/utils/date-range';
import { PrismaService } from '../prisma/prisma.service';
import { DoctorDto } from './doctors.dto';

@Injectable()
export class DoctorsService {
  constructor(private readonly prisma: PrismaService) {}

  /** Doctors on staff by the end of the range, available ones first. */
  async list(
    hospitalId: string,
    range: RangeWithPrevious,
    page: number,
    limit: number,
    available?: boolean,
  ): Promise<Paginated<DoctorDto>> {
    const where: Prisma.DoctorWhereInput = {
      hospitalId,
      joinedAt: { lt: range.end },
      ...(available === undefined ? {} : { isAvailable: available }),
    };
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.doctor.findMany({
        where,
        include: { department: { select: { id: true, name: true } } },
        orderBy: [{ isAvailable: 'desc' }, { name: 'asc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.doctor.count({ where }),
    ]);

    const counts = rows.length
      ? await this.prisma.appointment.groupBy({
          by: ['doctorId'],
          where: {
            hospitalId,
            doctorId: { in: rows.map((d) => d.id) },
            scheduledAt: { gte: range.start, lt: range.end },
          },
          _count: { _all: true },
        })
      : [];
    const countBy = new Map(counts.map((c) => [c.doctorId, c._count._all]));

    return {
      data: rows.map((d) => ({
        id: d.id,
        name: d.name,
        department: d.department,
        avatarUrl: d.avatarUrl,
        isAvailable: d.isAvailable,
        availability: d.isAvailable ? 'AVAILABLE' : 'UNAVAILABLE',
        appointmentsInRange: countBy.get(d.id) ?? 0,
        joinedAt: d.joinedAt,
      })),
      meta: pageMeta(page, limit, total),
    };
  }

  /** Scoped lookup: another hospital's doctor id returns 404. */
  async findOne(hospitalId: string, id: string) {
    const doctor = await this.prisma.doctor.findFirst({
      where: { id, hospitalId },
      include: { department: { select: { id: true, name: true } } },
    });
    if (!doctor) throw new NotFoundException('Doctor not found');
    return {
      id: doctor.id,
      name: doctor.name,
      email: doctor.email,
      phone: doctor.phone,
      department: doctor.department,
      avatarUrl: doctor.avatarUrl,
      isAvailable: doctor.isAvailable,
      availability: doctor.isAvailable ? 'AVAILABLE' : 'UNAVAILABLE',
      joinedAt: doctor.joinedAt,
    };
  }
}
