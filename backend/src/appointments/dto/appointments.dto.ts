import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { AppointmentStatus, SessionType } from '@prisma/client';
import { IsEnum, IsOptional } from 'class-validator';
import { PaginatedRangeQueryDto } from '../../common/dto/pagination-query.dto';

export class AppointmentsQueryDto extends PaginatedRangeQueryDto {
  @ApiPropertyOptional({ enum: AppointmentStatus, description: 'Only appointments with this status' })
  @IsOptional()
  @IsEnum(AppointmentStatus, { message: `status must be one of: ${Object.values(AppointmentStatus).join(', ')}` })
  status?: AppointmentStatus;
}

class PersonRef {
  @ApiProperty() id: string;
  @ApiProperty() name: string;
}

class DoctorRef extends PersonRef {
  @ApiProperty({ nullable: true, type: String, example: '/doctors/doc1.webp' }) avatarUrl: string | null;
}

class PatientRef extends PersonRef {
  @ApiProperty({ example: 'PT0025' }) code: string;
  @ApiProperty({ enum: ['MALE', 'FEMALE'] }) gender: string;
}

export class AppointmentDto {
  @ApiProperty() id: string;
  @ApiProperty({ type: PatientRef }) patient: PatientRef;
  @ApiProperty({ type: DoctorRef }) doctor: DoctorRef;
  @ApiProperty({ type: PersonRef }) department: PersonRef;
  @ApiProperty({ enum: SessionType }) sessionType: SessionType;
  @ApiProperty({ enum: AppointmentStatus }) status: AppointmentStatus;
  @ApiProperty() scheduledAt: Date;
  @ApiProperty() endsAt: Date;
  @ApiProperty({ description: 'When the appointment was requested' }) requestedAt: Date;
  @ApiProperty({ nullable: true, type: String }) diagnosis: string | null;
}

class PageMetaDto {
  @ApiProperty() page: number;
  @ApiProperty() limit: number;
  @ApiProperty() total: number;
  @ApiProperty() totalPages: number;
}

export class AppointmentPageDto {
  @ApiProperty({ type: [AppointmentDto] }) data: AppointmentDto[];
  @ApiProperty({ type: PageMetaDto }) meta: PageMetaDto;
}
