import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { appValidationPipe } from './common/pipes/validation.pipe';
import { PrismaClientExceptionFilter } from './common/filters/prisma-client-exception.filter';
import { LoggingInterceptor } from './common/interceptors/logging.interceptor';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService);

  app.useGlobalPipes(appValidationPipe);
  app.useGlobalFilters(new PrismaClientExceptionFilter());
  app.useGlobalInterceptors(new LoggingInterceptor());
  app.enableCors({
    origin: config.get<string>('corsOrigin', 'http://localhost:3000'),
  });

  const swaggerConfig = new DocumentBuilder()
    .setTitle('Referral Campaign Mini-App API')
    .setDescription('Internal referral campaign management API')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  SwaggerModule.setup('docs', app, SwaggerModule.createDocument(app, swaggerConfig));

  const port = config.get<number>('port', 3001);
  await app.listen(port);
  // eslint-disable-next-line no-console
  console.log(`API running on http://localhost:${port} (Swagger at /docs)`);
}

bootstrap();
