import { Injectable, Logger, Inject } from '@nestjs/common';
import type { IRatesRepository } from './interfaces/rates.repository.interface';
import { ConversionStrategyService } from './strategies/conversion-strategy.service';
import { ConversionResultDto } from '../dto/conversion-result.dto';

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
   * @returns ConversionResultDto with conversion result
   */
  async convert(
    from: string,
    to: string,
    amount: number,
  ): Promise<ConversionResultDto> {
    // DTO validation with @Transform ensures from and to are already uppercase
    // If same currency, return amount as is (rounded)
    if (from === to) {
      const roundedAmount = this.roundToDecimalPlaces(amount, DECIMAL_PLACES);
      const result: ConversionResultDto = {
        from,
        to,
        amount,
        result: roundedAmount,
      };
      return result;
    }

    // Fetch rates from repository
    const rates = await this.ratesRepository.fetchRates();

    // Use Strategy Pattern to perform conversion
    // The strategy service will try strategies in order until one can handle it
    const convertedAmount = this.conversionStrategyService.convert(
      from,
      to,
      amount,
      rates,
    );

    const result = this.roundToDecimalPlaces(convertedAmount, DECIMAL_PLACES);

    this.logger.debug(
      `Converted ${amount} ${from} = ${result} ${to}`,
    );

    const conversionResult: ConversionResultDto = {
      from,
      to,
      amount,
      result,
    };
    return conversionResult;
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

