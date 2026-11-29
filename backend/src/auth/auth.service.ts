import { Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';
import { AuthUser, JwtPayload } from './auth-user';
import { AuthUserResponse, LoginDto, LoginResponse } from './dto/login.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  async login({ email, password }: LoginDto): Promise<LoginResponse> {
    const user = await this.prisma.user.findUnique({
      where: { email: email.toLowerCase() },
      include: { hospital: { select: { id: true, name: true } } },
    });
    // Same error for unknown email and wrong password, so emails can't be probed.
    const ok = user ? await bcrypt.compare(password, user.passwordHash) : false;
    if (!user || !ok) throw new UnauthorizedException('Invalid email or password');

    const payload: JwtPayload = {
      sub: user.id,
      hospitalId: user.hospitalId,
      role: user.role,
      email: user.email,
    };
    return {
      accessToken: await this.jwt.signAsync(payload),
      tokenType: 'Bearer',
      expiresIn: this.config.get<string>('JWT_EXPIRES_IN', '1d'),
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        hospital: user.hospital,
      },
    };
  }

  async me(authUser: AuthUser): Promise<AuthUserResponse> {
    const user = await this.prisma.user.findFirst({
      where: { id: authUser.userId, hospitalId: authUser.hospitalId },
      include: { hospital: { select: { id: true, name: true } } },
    });
    if (!user) throw new NotFoundException('User not found');
    return { id: user.id, name: user.name, email: user.email, role: user.role, hospital: user.hospital };
  }
}
