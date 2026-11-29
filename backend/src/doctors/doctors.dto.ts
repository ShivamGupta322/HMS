import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsOptional } from 'class-validator';
import { PaginatedRangeQueryDto } from '../common/dto/pagination-query.dto';

export class DoctorsQueryDto extends PaginatedRangeQueryDto {
  @ApiPropertyOptional({ description: 'Only available (true) or unavailable (false) doctors' })
  @IsOptional()
  @Transform(({ value }) => (value === 'true' ? true : value === 'false' ? false : value))
  @IsBoolean({ message: 'available must be true or false' })
  available?: boolean;
}

class DepartmentRef {
  @ApiProperty() id: string;
  @ApiProperty({ example: 'Cardiology' }) name: string;
}

export class DoctorDto {
  @ApiProperty() id: string;
  @ApiProperty({ example: 'Dr. William Harrison' }) name: string;
  @ApiProperty({ type: DepartmentRef }) department: DepartmentRef;
  @ApiProperty({ nullable: true, type: String, example: '/doctors/doc1.webp' }) avatarUrl: string | null;
  @ApiProperty() isAvailable: boolean;
  @ApiProperty({ enum: ['AVAILABLE', 'UNAVAILABLE'] }) availability: 'AVAILABLE' | 'UNAVAILABLE';
  @ApiProperty({ description: 'Appointments with this doctor in the range' }) appointmentsInRange: number;
  @ApiProperty() joinedAt: Date;
}

class PageMetaDto {
  @ApiProperty() page: number;
  @ApiProperty() limit: number;
  @ApiProperty() total: number;
  @ApiProperty() totalPages: number;
}

export class DoctorPageDto {
  @ApiProperty({ type: [DoctorDto] }) data: DoctorDto[];
  @ApiProperty({ type: PageMetaDto }) meta: PageMetaDto;
}
