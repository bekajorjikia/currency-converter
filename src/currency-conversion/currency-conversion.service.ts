import { Injectable, Logger, Inject } from '@nestjs/common';
import type { IRatesRepository } from './repositories/rates.repository.interface';
import { ConversionStrategyService } from './strategies/conversion-strategy.service';

const DECIMAL_PLACES = 2; // Standard currency decimal places

@Injectable()
export class CurrencyConversionService {
  private readonly logger = new Logger(CurrencyConversionService.name);

  constructor(
    @Inject('IRatesRepository')
    private readonly ratesRepository: IRatesRepository,
    private readonly conversionStrategyService: ConversionStrategyService,
  ) {}

  /**
   * Converts amount from one currency to another
   * Uses Strategy Pattern to select the appropriate conversion method:
   * - Direct conversion if direct rate exists
   * - Cross conversion via base currency (UAH) if direct rate doesn't exist
   *
   * @param from Source currency code (ISO 4217)
   * @param to Target currency code (ISO 4217)
   * @param amount Amount to convert
   * @returns Converted amount
   */
  async convert(
    from: string,
    to: string,
    amount: number,
  ): Promise<{ from: string; to: string; amount: number; result: number }> {
    const fromUpper = from.toUpperCase();
    const toUpper = to.toUpperCase();

    // If same currency, return amount as is (rounded)
    if (fromUpper === toUpper) {
      const roundedAmount = this.roundToDecimalPlaces(amount, DECIMAL_PLACES);
      return {
        from: fromUpper,
        to: toUpper,
        amount,
        result: roundedAmount,
      };
    }

    // Fetch rates from repository
    const rates = await this.ratesRepository.fetchRates();

    // Use Strategy Pattern to perform conversion
    // The strategy service will try strategies in order until one can handle it
    const convertedAmount = this.conversionStrategyService.convert(
      fromUpper,
      toUpper,
      amount,
      rates,
    );

    const result = this.roundToDecimalPlaces(convertedAmount, DECIMAL_PLACES);

    this.logger.debug(
      `Converted ${amount} ${fromUpper} = ${result} ${toUpper}`,
    );

    return {
      from: fromUpper,
      to: toUpper,
      amount,
      result,
    };
  }

  /**
   * Rounds a number to specified decimal places
   * Uses proper rounding to avoid floating-point precision issues
   */
  private roundToDecimalPlaces(value: number, decimalPlaces: number): number {
    const factor = Math.pow(10, decimalPlaces);
    return Math.round(value * factor) / factor;
  }
}

