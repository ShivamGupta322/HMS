import { ValidationPipe } from '@nestjs/common';

/**
 * Global validation:
 *  - whitelist + forbidNonWhitelisted: unknown query/body fields are rejected
 *    with 400. In particular `?hospitalId=...` can never reach a handler, so
 *    the only hospitalId any service sees is the one from the JWT.
 *  - transform: query strings are converted to the DTO types (page -> number).
 */
export function createValidationPipe(): ValidationPipe {
  return new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
    transformOptions: { enableImplicitConversion: false },
  });
}
