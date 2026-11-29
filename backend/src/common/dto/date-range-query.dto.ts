import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsOptional,
  registerDecorator,
  ValidationArguments,
  ValidationOptions,
} from 'class-validator';
import { DAY_MS, MAX_RANGE_DAYS, parseIsoDay } from '../utils/date-range';

/** Strict calendar date: YYYY-MM-DD that actually exists. */
export function IsIsoDay(options?: ValidationOptions) {
  return (object: object, propertyName: string) =>
    registerDecorator({
      name: 'isIsoDay',
      target: object.constructor,
      propertyName,
      options: { message: `${propertyName} must be a valid date in YYYY-MM-DD format`, ...options },
      validator: {
        validate: (value: unknown) => typeof value === 'string' && parseIsoDay(value) !== null,
      },
    });
}

/** `to` must be on/after `from`, and the range may not exceed MAX_RANGE_DAYS. */
export function IsValidRangeEnd(fromProperty: string, options?: ValidationOptions) {
  return (object: object, propertyName: string) =>
    registerDecorator({
      name: 'isValidRangeEnd',
      target: object.constructor,
      propertyName,
      constraints: [fromProperty],
      options,
      validator: {
        validate(value: unknown, args: ValidationArguments) {
          const fromValue = (args.object as Record<string, unknown>)[args.constraints[0]];
          if (typeof value !== 'string' || typeof fromValue !== 'string') return true;
          const to = parseIsoDay(value);
          const from = parseIsoDay(fromValue);
          if (!to || !from) return true; // format errors are reported by IsIsoDay
          const days = (to.getTime() - from.getTime()) / DAY_MS + 1;
          return days >= 1 && days <= MAX_RANGE_DAYS;
        },
        defaultMessage(args: ValidationArguments) {
          const fromValue = (args.object as Record<string, unknown>)[args.constraints[0]] as string;
          const to = parseIsoDay(args.value as string);
          const from = parseIsoDay(fromValue);
          if (to && from && from > to) return '`from` must be on or before `to`';
          return `date range cannot be longer than ${MAX_RANGE_DAYS} days`;
        },
      },
    });
}

export class DateRangeQueryDto {
  @ApiPropertyOptional({
    example: '2025-05-25',
    description: 'Start date (inclusive, YYYY-MM-DD, UTC). Defaults to 6 days before `to`.',
  })
  @IsOptional()
  @IsIsoDay()
  from?: string;

  @ApiPropertyOptional({
    example: '2025-05-31',
    description: 'End date (inclusive, YYYY-MM-DD, UTC). Defaults to today.',
  })
  @IsOptional()
  @IsIsoDay()
  @IsValidRangeEnd('from')
  to?: string;
}
