import { ValidationPipe } from '@nestjs/common';

/**
 * Shared ValidationPipe configuration: strips unknown properties,
 * rejects extra fields, and transforms payloads into DTO instances.
 */
export const appValidationPipe = new ValidationPipe({
  whitelist: true,
  forbidNonWhitelisted: true,
  transform: true,
  transformOptions: { enableImplicitConversion: true },
});
