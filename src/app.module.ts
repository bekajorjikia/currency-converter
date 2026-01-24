import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller';
import configuration from './config/configuration';
import { CurrencyConversionModule } from './currency-conversion/currency-conversion.module';
import { HttpExceptionFilter } from './filters/http-exception.filter';
import { CacheModule } from './common/services/cache.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
      load: [configuration],
    }),
    CacheModule, // Global cache module
    CurrencyConversionModule, // Provides CurrencyConversionService and Strategy Pattern
  ],
  controllers: [AppController],
  providers: [HttpExceptionFilter],
})
export class AppModule {}
