/**
 * Hospital isolation: an admin of hospital A must never see hospital B's data.
 *
 * The guarantee is made in three places, and each one is tested here:
 *  1. JwtAuthGuard takes hospitalId only from the verified token.
 *  2. The global ValidationPipe rejects any extra query field such as
 *     ?hospitalId=..., so a client can't pass a different hospital in.
 *  3. Every service query filters on the hospitalId it is given: by-id
 *     lookups use (id AND hospitalId), and raw SQL is parameterised with it.
 */
import { BadRequestException, ExecutionContext, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { Prisma } from '@prisma/client';
import { AppointmentsService } from './appointments/appointments.service';
import { AuthUser } from './auth/auth-user';
import { JwtAuthGuard } from './auth/jwt-auth.guard';
import { DateRangeQueryDto } from './common/dto/date-range-query.dto';
import { resolveRange } from './common/utils/date-range';
import { createValidationPipe } from './common/validation';
import { DashboardService } from './dashboard/dashboard.service';
import { SummaryCache } from './dashboard/summary-cache';
import { DoctorsService } from './doctors/doctors.service';
import { PrismaService } from './prisma/prisma.service';

const HOSPITAL_A = '11111111-1111-4111-8111-111111111111';
const HOSPITAL_B = '22222222-2222-4222-8222-222222222222';
const APPOINTMENT_OF_B = '33333333-3333-4333-8333-333333333333';

const range = resolveRange('2025-05-25', '2025-05-31');

/** Fake Prisma that only knows one appointment/doctor, owned by hospital B. */
function makePrisma() {
  const rowOfB = { id: APPOINTMENT_OF_B, hospitalId: HOSPITAL_B };
  const findFirst = jest.fn(async ({ where }: { where: { id: string; hospitalId: string } }) =>
    where.id === rowOfB.id && where.hospitalId === rowOfB.hospitalId ? { ...rowOfB } : null,
  );
  return {
    appointment: { findFirst },
    doctor: { findFirst: jest.fn(findFirst), findMany: jest.fn(async () => []) },
    department: { findMany: jest.fn(async () => []) },
    $queryRaw: jest.fn(async () => []),
  };
}

describe('Hospital isolation', () => {
  describe('by-id lookups', () => {
    it("returns 404 when hospital A asks for hospital B's appointment id", async () => {
      const prisma = makePrisma();
      const service = new AppointmentsService(prisma as unknown as PrismaService);

      await expect(service.findOne(HOSPITAL_A, APPOINTMENT_OF_B)).rejects.toBeInstanceOf(NotFoundException);
      expect(prisma.appointment.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({ where: { id: APPOINTMENT_OF_B, hospitalId: HOSPITAL_A } }),
      );
    });

    it("returns 404 when hospital A asks for hospital B's doctor id", async () => {
      const prisma = makePrisma();
      const service = new DoctorsService(prisma as unknown as PrismaService);
      await expect(service.findOne(HOSPITAL_A, APPOINTMENT_OF_B)).rejects.toBeInstanceOf(NotFoundException);
      expect(prisma.doctor.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({ where: { id: APPOINTMENT_OF_B, hospitalId: HOSPITAL_A } }),
      );
    });
  });

  describe('dashboard queries', () => {
    function makeService() {
      const prisma = makePrisma();
      const cache = new SummaryCache({ get: () => 0 } as never); // caching off
      return { prisma, service: new DashboardService(prisma as unknown as PrismaService, cache as never) };
    }

    /** Every raw SQL call must bind the caller's hospitalId and never the other one. */
    function expectAllRawQueriesScopedTo(prisma: ReturnType<typeof makePrisma>, hospitalId: string, other: string) {
      expect(prisma.$queryRaw).toHaveBeenCalled();
      for (const [sql] of prisma.$queryRaw.mock.calls as unknown as [Prisma.Sql][]) {
        expect(sql.values).toContain(hospitalId);
        expect(sql.values).not.toContain(other);
        expect(sql.sql).toMatch(/hospital_id = \?/);
      }
    }

    it.each([
      ['getSummary', (s: DashboardService, h: string) => s.getSummary(h, range)],
      ['getPatientStats', (s: DashboardService, h: string) => s.getPatientStats(h, range)],
      ['getGenderSplit', (s: DashboardService, h: string) => s.getGenderSplit(h, range)],
      ['getTopDepartments', (s: DashboardService, h: string) => s.getTopDepartments(h, range, 6)],
    ])('%s binds only the signed-in hospital to every query', async (_name, call) => {
      const { prisma, service } = makeService();
      await call(service, HOSPITAL_A);
      expectAllRawQueriesScopedTo(prisma, HOSPITAL_A, HOSPITAL_B);
    });

    it('caches summaries per hospital, so B never gets A’s cached numbers', async () => {
      const prisma = makePrisma();
      const cache = new SummaryCache({ get: () => 60 } as never);
      const service = new DashboardService(prisma as unknown as PrismaService, cache as never);

      await service.getSummary(HOSPITAL_A, range);
      const callsAfterA = prisma.$queryRaw.mock.calls.length;
      await service.getSummary(HOSPITAL_B, range); // must not be a cache hit
      expect(prisma.$queryRaw.mock.calls.length).toBeGreaterThan(callsAfterA);
      expect(cache.key(HOSPITAL_A, range.from, range.to)).not.toBe(cache.key(HOSPITAL_B, range.from, range.to));
    });
  });

  describe('request input', () => {
    it('rejects a hospitalId passed in the query string', async () => {
      const pipe = createValidationPipe();
      await expect(
        pipe.transform(
          { from: '2025-05-25', to: '2025-05-31', hospitalId: HOSPITAL_B },
          { type: 'query', metatype: DateRangeQueryDto },
        ),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('takes hospitalId from the verified token, not from the URL', async () => {
      const jwt = new JwtService({ secret: 'test-secret' });
      const guard = new JwtAuthGuard(jwt, new Reflector());
      const token = await jwt.signAsync({ sub: 'user-a', hospitalId: HOSPITAL_A, role: 'ADMIN', email: 'a@x.test' });
      const request: { headers: Record<string, string>; query: Record<string, string>; user?: AuthUser } = {
        headers: { authorization: `Bearer ${token}` },
        query: { hospitalId: HOSPITAL_B },
      };
      const ctx = {
        getHandler: () => function handler() {},
        getClass: () => class Controller {},
        switchToHttp: () => ({ getRequest: () => request }),
      } as unknown as ExecutionContext;

      await expect(guard.canActivate(ctx)).resolves.toBe(true);
      expect(request.user?.hospitalId).toBe(HOSPITAL_A);
    });

    it('rejects a token signed with a different secret (e.g. a forged hospitalId)', async () => {
      const forged = await new JwtService({ secret: 'attacker' }).signAsync({ sub: 'x', hospitalId: HOSPITAL_B });
      const guard = new JwtAuthGuard(new JwtService({ secret: 'test-secret' }), new Reflector());
      const ctx = {
        getHandler: () => function handler() {},
        getClass: () => class Controller {},
        switchToHttp: () => ({ getRequest: () => ({ headers: { authorization: `Bearer ${forged}` } }) }),
      } as unknown as ExecutionContext;
      await expect(guard.canActivate(ctx)).rejects.toBeInstanceOf(UnauthorizedException);
    });
  });
});
