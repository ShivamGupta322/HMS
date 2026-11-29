import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';
import { DateRangeQueryDto } from '../../common/dto/date-range-query.dto';

export class RangeInfo {
  @ApiProperty({ example: '2025-05-25' }) from: string;
  @ApiProperty({ example: '2025-05-31' }) to: string;
  @ApiPropertyOptional({ example: 7 }) days?: number;
}

export class Metric {
  @ApiProperty({ example: 108 }) value: number;
  @ApiProperty({ example: 90, description: 'Value in the previous period of the same length' })
  previous: number;
  @ApiProperty({
    example: 20,
    nullable: true,
    type: Number,
    description: '% change vs previous period, 1 decimal. null when the previous value is 0 and the current is not.',
  })
  changePct: number | null;
  @ApiProperty({ type: [Number], description: 'One value per day in the range (for the sparkline)' })
  trend: number[];
}

export class SummaryResponse {
  @ApiProperty({ type: RangeInfo }) range: RangeInfo;
  @ApiProperty({ type: RangeInfo }) previousRange: RangeInfo;
  @ApiProperty({ type: Metric, description: 'Distinct patients with an appointment in the range' })
  patients: Metric;
  @ApiProperty({ type: Metric, description: 'Appointments scheduled in the range (any status)' })
  appointments: Metric;
  @ApiProperty({ type: Metric, description: 'Doctor headcount on the last day of the range' })
  doctors: Metric;
  @ApiProperty({ type: Metric, description: 'Sum of PAID transactions in the range' })
  transactions: Metric;
}

export class DailyPatientStatsDto {
  @ApiProperty({ example: '2025-05-25' }) date: string;
  @ApiProperty() newPatients: number;
  @ApiProperty() oldPatients: number;
  @ApiProperty() total: number;
}

export class PatientStatsTotals {
  @ApiProperty() newPatients: number;
  @ApiProperty() oldPatients: number;
  @ApiProperty({ description: 'Sum of daily totals' }) patientVisits: number;
  @ApiProperty({ description: 'Distinct patients in the range' }) uniquePatients: number;
}

export class PatientStatsResponse {
  @ApiProperty({ type: RangeInfo }) range: RangeInfo;
  @ApiProperty({ type: [DailyPatientStatsDto] }) days: DailyPatientStatsDto[];
  @ApiProperty({ type: PatientStatsTotals }) totals: PatientStatsTotals;
}

export class GenderSlice {
  @ApiProperty() count: number;
  @ApiProperty({ example: 54.2 }) percentage: number;
  @ApiProperty() previous: number;
  @ApiProperty({ nullable: true, type: Number }) changePct: number | null;
}

export class GenderSplitResponse {
  @ApiProperty({ type: RangeInfo }) range: RangeInfo;
  @ApiProperty({ description: 'Distinct patients seen in the range' }) total: number;
  @ApiProperty({ type: GenderSlice }) male: GenderSlice;
  @ApiProperty({ type: GenderSlice }) female: GenderSlice;
}

export class DepartmentStat {
  @ApiProperty() id: string;
  @ApiProperty({ example: 'Cardiology' }) name: string;
  @ApiProperty() appointments: number;
  @ApiProperty({ example: 2512.32 }) revenue: number;
  @ApiProperty({ example: 21.4, description: '% of all appointments in the range' }) share: number;
}

export class TopDepartmentsResponse {
  @ApiProperty({ type: RangeInfo }) range: RangeInfo;
  @ApiProperty() totalAppointments: number;
  @ApiProperty() totalRevenue: number;
  @ApiProperty() previousPeriodAppointments: number;
  @ApiProperty({ nullable: true, type: Number }) appointmentsChangePct: number | null;
  @ApiProperty({ type: [DepartmentStat] }) departments: DepartmentStat[];
}

export class TopDepartmentsQueryDto extends DateRangeQueryDto {
  @ApiPropertyOptional({ default: 6, minimum: 1, maximum: 20 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(20)
  limit: number = 6;
}
