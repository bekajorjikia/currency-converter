import { Rate } from '../interfaces/rate.interface';

/**
 * Validates if a rate value is valid (positive, finite, non-zero)
 * @param rate The rate value to validate
 * @returns true if rate is valid, false otherwise
 */
export function isValidRate(rate: number): boolean {
  return Number.isFinite(rate) && rate > 0;
}

/**
 * Helper function to get exchange rate between two currencies
 * Supports both direct rates (A/B) and inverted rates (B/A = 1/(A/B))
 *
 * @param from Source currency code (ISO 4217)
 * @param to Target currency code (ISO 4217)
 * @param rates Array of Rate objects
 * @returns Exchange rate (number) or null if not found
 */
export function getRate(
  from: string,
  to: string,
  rates: Rate[],
): number | null {
  const fromUpper = from.toUpperCase();
  const toUpper = to.toUpperCase();

  // Try direct rate: from -> to
  const directRate = rates.find(
    (rate) => rate.ccy1 === fromUpper && rate.ccy2 === toUpper,
  );

  if (directRate && isValidRate(directRate.midRate)) {
    return directRate.midRate;
  }

  // Try inverted rate: to -> from (invert: if A/B = r, then B/A = 1/r)
  const invertedRate = rates.find(
    (rate) => rate.ccy1 === toUpper && rate.ccy2 === fromUpper,
  );

  if (invertedRate && isValidRate(invertedRate.midRate)) {
    return 1 / invertedRate.midRate;
  }

  return null;
}

