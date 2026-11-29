import { BadRequestException } from '@nestjs/common';
import { AppointmentsQueryDto } from '../../appointments/dto/appointments.dto';
import { createValidationPipe } from '../validation';
import { DateRangeQueryDto } from './date-range-query.dto';

describe('query validation', () => {
  const pipe = createValidationPipe();
  const run = (value: Record<string, unknown>, metatype: new () => object = DateRangeQueryDto) =>
    pipe.transform(value, { type: 'query', metatype });

  it('accepts a valid range', async () => {
    await expect(run({ from: '2025-05-25', to: '2025-05-31' })).resolves.toMatchObject({ from: '2025-05-25' });
  });

  it.each([
    [{ from: '2025-02-30', to: '2025-03-01' }, 'impossible date'],
    [{ from: 'yesterday' }, 'not a date'],
    [{ from: '2025-06-01', to: '2025-05-01' }, 'from after to'],
    [{ from: '2020-01-01', to: '2025-01-01' }, 'range too long'],
  ])('rejects %j (%s)', async (query: Record<string, unknown>, _reason: string) => {
    await expect(run(query)).rejects.toBeInstanceOf(BadRequestException);
  });

  it.each([{ page: '0' }, { page: '-1' }, { page: '1.5' }, { page: 'abc' }, { limit: '500' }])(
    'rejects invalid pagination %j',
    async (query) => {
      await expect(run(query, AppointmentsQueryDto)).rejects.toBeInstanceOf(BadRequestException);
    },
  );

  it('converts page and limit to numbers with defaults', async () => {
    await expect(run({ page: '3' }, AppointmentsQueryDto)).resolves.toMatchObject({ page: 3, limit: 10 });
  });

  it('rejects an unknown status', async () => {
    await expect(run({ status: 'DONE' }, AppointmentsQueryDto)).rejects.toBeInstanceOf(BadRequestException);
  });
});
