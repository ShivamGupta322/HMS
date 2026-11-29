import { Controller, Get, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { AuthUser, CurrentUser } from '../auth/auth-user';
import { PaginatedRangeQueryDto } from '../common/dto/pagination-query.dto';
import { rangeFromQuery } from '../common/utils/range-from-query';
import { AppointmentsService } from './appointments.service';
import { AppointmentDto, AppointmentPageDto, AppointmentsQueryDto } from './dto/appointments.dto';

@ApiTags('Appointments')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Missing or invalid token' })
@Controller('appointments')
export class AppointmentsController {
  constructor(private readonly appointments: AppointmentsService) {}

  @Get()
  @ApiOkResponse({ type: AppointmentPageDto, description: 'Latest appointments in the range, paginated' })
  @ApiBadRequestResponse({ description: 'Invalid dates, page, limit or status' })
  list(@CurrentUser() user: AuthUser, @Query() q: AppointmentsQueryDto) {
    return this.appointments.list(user.hospitalId, rangeFromQuery(q), q.page, q.limit, q.status);
  }

  @Get('requests')
  @ApiOkResponse({ type: AppointmentPageDto, description: 'Pending appointment requests received in the range' })
  requests(@CurrentUser() user: AuthUser, @Query() q: PaginatedRangeQueryDto) {
    return this.appointments.requests(user.hospitalId, rangeFromQuery(q), q.page, q.limit);
  }

  @Get(':id')
  @ApiOkResponse({ type: AppointmentDto })
  @ApiNotFoundResponse({ description: 'No appointment with this id in your hospital' })
  findOne(@CurrentUser() user: AuthUser, @Param('id', new ParseUUIDPipe()) id: string) {
    return this.appointments.findOne(user.hospitalId, id);
  }
}
