import { createParamDecorator, ExecutionContext, SetMetadata } from '@nestjs/common';
import { Role } from '@prisma/client';

/** Claims carried in the signed JWT. */
export interface JwtPayload {
  sub: string;
  hospitalId: string;
  role: Role;
  email: string;
}

/** The signed-in user attached to the request by JwtAuthGuard. */
export interface AuthUser {
  userId: string;
  hospitalId: string;
  role: Role;
  email: string;
}

/**
 * Injects the signed-in user. The hospitalId on it comes only from the
 * verified token, never from the URL, query or body. Every service method
 * that reads tenant data takes this hospitalId as its first argument.
 */
export const CurrentUser = createParamDecorator((_: unknown, ctx: ExecutionContext): AuthUser => {
  return ctx.switchToHttp().getRequest().user;
});

export const IS_PUBLIC_KEY = 'isPublic';
/** Marks a route as reachable without a token (only the login route). */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
