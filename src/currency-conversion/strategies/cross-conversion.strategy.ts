import { Injectable } from '@nestjs/common';
import { IConversionStrategy } from '../interfaces/conversion.strategy';
import { Rate } from '../interfaces/rate.interface';
import { getRate } from '../helpers/rate.helper';
import { BadRequestException } from '@nestjs/common';

const BASE_CURRENCY = 'UAH';

/**
 * Cross conversion strategy via base currency (UAH)
 * Converts currencies when direct rate doesn't exist
 * Example: EUR → GBP = EUR → UAH → GBP
 */
@Injectable()
export class CrossConversionStrategy implements IConversionStrategy {
  canHandle(from: string, to: string, rates: Rate[]): boolean {
    const fromUpper = from.toUpperCase();
    const toUpper = to.toUpperCase();

    // Check if both currencies can be converted via base currency
    const fromToBaseRate = getRate(fromUpper, BASE_CURRENCY, rates);
    const baseToToRate = getRate(BASE_CURRENCY, toUpper, rates);

    return fromToBaseRate !== null && baseToToRate !== null;
  }

  convert(
    from: string,
    to: string,
    amount: number,
    rates: Rate[],
  ): number {
    const fromUpper = from.toUpperCase();
    const toUpper = to.toUpperCase();

    // Get rates: from → UAH → to
    const fromToBaseRate = getRate(fromUpper, BASE_CURRENCY, rates);
    const baseToToRate = getRate(BASE_CURRENCY, toUpper, rates);

    if (fromToBaseRate === null || baseToToRate === null) {
      const missingRates: string[] = [];
      if (fromToBaseRate === null) {
        missingRates.push(`${fromUpper} → ${BASE_CURRENCY}`);
      }
      if (baseToToRate === null) {
        missingRates.push(`${BASE_CURRENCY} → ${toUpper}`);
      }

      throw new BadRequestException(
        `Rate not found. Missing rates: ${missingRates.join(', ')}`,
      );
    }

    // Convert: amount * (from → UAH) * (UAH → to)
    return amount * fromToBaseRate * baseToToRate;
  }
}

