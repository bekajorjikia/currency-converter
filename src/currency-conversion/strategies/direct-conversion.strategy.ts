import { Injectable } from '@nestjs/common';
import { IConversionStrategy } from '../interfaces/conversion.strategy';
import { Rate } from '../interfaces/rate.interface';
import { getRate } from '../helpers/rate.helper';

/**
 * Direct conversion strategy
 * Converts currencies when a direct exchange rate exists
 * Example: USD → EUR (if USD/EUR rate exists)
 */
@Injectable()
export class DirectConversionStrategy implements IConversionStrategy {
  canHandle(from: string, to: string, rates: Rate[]): boolean {
    const rate = getRate(from.toUpperCase(), to.toUpperCase(), rates);
    return rate !== null;
  }

  convert(
    from: string,
    to: string,
    amount: number,
    rates: Rate[],
  ): number {
    const fromUpper = from.toUpperCase();
    const toUpper = to.toUpperCase();
    const rate = getRate(fromUpper, toUpper, rates);

    if (rate === null) {
      throw new Error(
        `Direct conversion rate not found for ${fromUpper} → ${toUpper}`,
      );
    }

    return amount * rate;
  }
}

