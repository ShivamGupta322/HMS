import { Controller, Get, Query } from '@nestjs/common';
import { ApiBadRequestResponse, ApiBearerAuth, ApiOkResponse, ApiTags, ApiUnauthorizedResponse } from '@nestjs/swagger';
import { AuthUser, CurrentUser } from '../auth/auth-user';
import { PaginatedRangeQueryDto } from '../common/dto/pagination-query.dto';
import { rangeFromQuery } from '../common/utils/range-from-query';
import { PatientsService } from './patients.service';

@ApiTags('Patients')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Missing or invalid token' })
@ApiBadRequestResponse({ description: 'Invalid dates, page or limit' })
@Controller()
export class PatientsController {
  constructor(private readonly patients: PatientsService) {}

  @Get('patients')
  @ApiOkResponse({ description: 'Patients seen in the range with their latest visit, diagnosis and department' })
  records(@CurrentUser() user: AuthUser, @Query() q: PaginatedRangeQueryDto) {
    return this.patients.records(user.hospitalId, rangeFromQuery(q), q.page, q.limit);
  }

  @Get('patient-reports')
  @ApiOkResponse({ description: 'Patient reports created in the range, newest first' })
  reports(@CurrentUser() user: AuthUser, @Query() q: PaginatedRangeQueryDto) {
    return this.patients.reports(user.hospitalId, rangeFromQuery(q), q.page, q.limit);
  }
}
