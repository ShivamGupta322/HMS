import { BadRequestException } from '@nestjs/common';
import { DateRangeQueryDto } from '../dto/date-range-query.dto';
import { MAX_RANGE_DAYS, RangeWithPrevious, resolveRange } from './date-range';

/**
 * Turns a validated query into a range. The DTO already rejects bad formats and
 * from > to when both are present; this also covers the cases where only one
 * side is given and the other is defaulted (e.g. ?from=2099-01-01).
 */
export function rangeFromQuery(query: DateRangeQueryDto, now: Date = new Date()): RangeWithPrevious {
  let range: RangeWithPrevious;
  try {
    range = resolveRange(query.from, query.to, now);
  } catch (e) {
    throw new BadRequestException((e as Error).message);
  }
  if (range.days > MAX_RANGE_DAYS) {
    throw new BadRequestException(`date range cannot be longer than ${MAX_RANGE_DAYS} days`);
  }
  return range;
}
