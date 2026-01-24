import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { HttpExceptionFilter } from './filters/http-exception.filter';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const configService = app.get(ConfigService);

  // Enable CORS - configurable via environment variable
  const corsOrigin = configService.get<string>('CORS_ORIGIN');
  app.enableCors({
    origin: corsOrigin || '*', // In production, specify exact origins
    credentials: true,
  });

  // Global exception filter with dependency injection
  const httpExceptionFilter = app.get(HttpExceptionFilter);
  app.useGlobalFilters(httpExceptionFilter);

  // Global validation pipe
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  // Set global prefix if configured
  const globalPrefix = configService.get<string>('GLOBAL_PREFIX');
  if (globalPrefix) {
    app.setGlobalPrefix(globalPrefix);
  }

  const config = new DocumentBuilder()
    .setTitle('Currency Converter API')
    .setDescription('API for currency conversion using Monobank exchange rates')
    .setVersion('1.0')
    .addTag('Currency Converter', 'Currency conversion endpoints')
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api', app, document);

  const port = configService.get<number>('port', 3000);
  await app.listen(port);
  
  console.log(`Application is running on: http://localhost:${port}`);
  if (globalPrefix) {
    console.log(`API prefix: /${globalPrefix}`);
  }
  console.log(`Swagger documentation: http://localhost:${port}/api`);
}
bootstrap();
