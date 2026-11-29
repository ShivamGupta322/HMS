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
import { rangeFromQuery } from '../common/utils/range-from-query';
import { DoctorPageDto, DoctorsQueryDto } from './doctors.dto';
import { DoctorsService } from './doctors.service';

@ApiTags('Doctors')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Missing or invalid token' })
@Controller('doctors')
export class DoctorsController {
  constructor(private readonly doctors: DoctorsService) {}

  @Get()
  @ApiOkResponse({ type: DoctorPageDto, description: 'Doctors with department and availability' })
  @ApiBadRequestResponse({ description: 'Invalid dates, page or limit' })
  list(@CurrentUser() user: AuthUser, @Query() q: DoctorsQueryDto) {
    return this.doctors.list(user.hospitalId, rangeFromQuery(q), q.page, q.limit, q.available);
  }

  @Get(':id')
  @ApiNotFoundResponse({ description: 'No doctor with this id in your hospital' })
  findOne(@CurrentUser() user: AuthUser, @Param('id', new ParseUUIDPipe()) id: string) {
    return this.doctors.findOne(user.hospitalId, id);
  }
}
