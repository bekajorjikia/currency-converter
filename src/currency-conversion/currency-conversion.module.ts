import { Module, OnModuleInit } from '@nestjs/common';
import { CurrencyConversionService } from './currency-conversion.service';
import { MonobankRatesRepository } from './repositories/monobank-rates.repository';
import { IRatesRepository } from './repositories/rates.repository.interface';
import { MonobankModule } from '../monobank/monobank.module';
import { CacheModule } from '../common/services/cache.module';
import { ConversionStrategyService } from './strategies/conversion-strategy.service';
import { DirectConversionStrategy } from './strategies/direct-conversion.strategy';
import { CrossConversionStrategy } from './strategies/cross-conversion.strategy';

@Module({
  imports: [MonobankModule, CacheModule],
  providers: [
    CurrencyConversionService,
    ConversionStrategyService,
    DirectConversionStrategy,
    CrossConversionStrategy,
    {
      provide: 'IRatesRepository',
      useClass: MonobankRatesRepository,
    },
  ],
  exports: [CurrencyConversionService, 'IRatesRepository'],
})
export class CurrencyConversionModule implements OnModuleInit {
  constructor(
    private readonly conversionStrategyService: ConversionStrategyService,
    private readonly directConversionStrategy: DirectConversionStrategy,
    private readonly crossConversionStrategy: CrossConversionStrategy,
  ) {}

  onModuleInit() {
    // Register conversion strategies in order of priority
    // Strategies are tried in the order they are registered
    // Direct conversion is tried first (faster, more accurate)
    this.conversionStrategyService.registerStrategy(
      this.directConversionStrategy,
    );
    // Cross conversion via UAH is used as fallback
    this.conversionStrategyService.registerStrategy(
      this.crossConversionStrategy,
    );
  }
}

