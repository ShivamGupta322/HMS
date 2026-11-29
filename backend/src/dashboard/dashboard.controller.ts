import { Controller, Get, Query } from '@nestjs/common';
import { ApiBadRequestResponse, ApiBearerAuth, ApiOkResponse, ApiTags, ApiUnauthorizedResponse } from '@nestjs/swagger';
import { AuthUser, CurrentUser } from '../auth/auth-user';
import { DateRangeQueryDto } from '../common/dto/date-range-query.dto';
import { rangeFromQuery } from '../common/utils/range-from-query';
import { DashboardService } from './dashboard.service';
import {
  GenderSplitResponse,
  PatientStatsResponse,
  SummaryResponse,
  TopDepartmentsQueryDto,
  TopDepartmentsResponse,
} from './dto/dashboard.responses';

@ApiTags('Dashboard')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Missing or invalid token' })
@ApiBadRequestResponse({ description: 'Invalid dates, from after to, or unknown query parameters' })
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboard: DashboardService) {}

  @Get('summary')
  @ApiOkResponse({ type: SummaryResponse, description: 'KPI cards with % change vs the previous period of the same length' })
  summary(@CurrentUser() user: AuthUser, @Query() query: DateRangeQueryDto) {
    return this.dashboard.getSummary(user.hospitalId, rangeFromQuery(query));
  }

  @Get('patient-stats')
  @ApiOkResponse({ type: PatientStatsResponse, description: 'Day-wise new vs old patients' })
  patientStats(@CurrentUser() user: AuthUser, @Query() query: DateRangeQueryDto) {
    return this.dashboard.getPatientStats(user.hospitalId, rangeFromQuery(query));
  }

  @Get('gender-split')
  @ApiOkResponse({ type: GenderSplitResponse, description: 'Male / female share of patients seen in the range' })
  genderSplit(@CurrentUser() user: AuthUser, @Query() query: DateRangeQueryDto) {
    return this.dashboard.getGenderSplit(user.hospitalId, rangeFromQuery(query));
  }

  @Get('top-departments')
  @ApiOkResponse({ type: TopDepartmentsResponse, description: 'Appointment count and revenue per department' })
  topDepartments(@CurrentUser() user: AuthUser, @Query() query: TopDepartmentsQueryDto) {
    return this.dashboard.getTopDepartments(user.hospitalId, rangeFromQuery(query), query.limit);
  }
}
