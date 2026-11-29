import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';

export class LoginDto {
  @ApiProperty({ example: 'admin@citycare.test' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'Admin@123' })
  @IsString()
  @MinLength(6)
  @MaxLength(128)
  password: string;
}

class HospitalInfo {
  @ApiProperty() id: string;
  @ApiProperty() name: string;
}

export class AuthUserResponse {
  @ApiProperty() id: string;
  @ApiProperty() name: string;
  @ApiProperty() email: string;
  @ApiProperty({ enum: ['ADMIN'] }) role: string;
  @ApiProperty({ type: HospitalInfo }) hospital: HospitalInfo;
}

export class LoginResponse {
  @ApiProperty() accessToken: string;
  @ApiProperty({ example: 'Bearer' }) tokenType: string;
  @ApiProperty({ example: '1d' }) expiresIn: string;
  @ApiProperty({ type: AuthUserResponse }) user: AuthUserResponse;
}
