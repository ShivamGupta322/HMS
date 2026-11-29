import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { createValidationPipe } from './common/validation';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.setGlobalPrefix('api/v1', { exclude: ['health'] });
  app.useGlobalPipes(createValidationPipe());
  app.enableCors({
    origin: (process.env.CORS_ORIGIN ?? 'http://localhost:5173').split(',').map((o) => o.trim()),
  });

  const swaggerConfig = new DocumentBuilder()
    .setTitle('HMS Dashboard API')
    .setDescription(
      'Admin dashboard API. Log in with POST /api/v1/auth/login, then click "Authorize" and paste the accessToken. ' +
        'All dates are YYYY-MM-DD (UTC, inclusive). Every response contains only the signed-in admin\'s hospital data.',
    )
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  SwaggerModule.setup('api/docs', app, SwaggerModule.createDocument(app, swaggerConfig), {
    swaggerOptions: { persistAuthorization: true },
  });

  const port = Number(process.env.PORT ?? 4000);
  await app.listen(port);
  Logger.log(`API on http://localhost:${port}/api/v1  |  Swagger on http://localhost:${port}/api/docs`, 'Bootstrap');
}

bootstrap();
