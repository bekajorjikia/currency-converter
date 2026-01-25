import { Rate } from '../interfaces/rate.interface';

/**
 * Strategy Pattern interface for different conversion strategies
 * Handles different conversion scenarios:
 * - Direct conversion (when direct rate exists)
 * - Cross conversion via base currency (UAH)
 * This pattern enables easy extension with new conversion methods
 */
export interface IConversionStrategy {
  /**
   * Checks if this strategy can handle the conversion
   * @param from Source currency code
   * @param to Target currency code
   * @param rates Available exchange rates
   * @returns true if this strategy can handle the conversion
   */
  canHandle(from: string, to: string, rates: Rate[]): boolean;

  /**
   * Performs the currency conversion
   * @param from Source currency code
   * @param to Target currency code
   * @param amount Amount to convert
   * @param rates Available exchange rates
   * @returns Converted amount
   */
  convert(
    from: string,
    to: string,
    amount: number,
    rates: Rate[],
  ): number;
}

