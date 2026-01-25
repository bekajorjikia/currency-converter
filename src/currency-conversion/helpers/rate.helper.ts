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
 * Note: from and to are expected to be validated by DTO before calling this function
 *
 * @param from Source currency code (ISO 4217, already validated)
 * @param to Target currency code (ISO 4217, already validated)
 * @param rates Array of Rate objects
 * @returns Exchange rate (number) or null if not found or rates array is invalid
 */
export function getRate(
  from: string,
  to: string,
  rates: Rate[],
): number | null {
  // Defensive check: rates should always be an array from repository
  // But in case of corrupted cache or unexpected data, we handle it gracefully
  // Note: from and to are already validated by DTO, so we skip that check here
  if (!rates || !Array.isArray(rates)) {
    return null;
  }

  const fromUpper = from.toUpperCase();
  const toUpper = to.toUpperCase();

  // Same currency - rate is always 1
  if (fromUpper === toUpper) {
    return 1;
  }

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
    const invertedValue = 1 / invertedRate.midRate;
    // Validate the inverted rate is still valid (not Infinity, NaN, or negative)
    if (isValidRate(invertedValue)) {
      return invertedValue;
    }
  }

  return null;
}

