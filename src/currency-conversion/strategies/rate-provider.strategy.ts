import { Rate } from '../interfaces/rate.interface';

/**
 * Strategy Pattern interface for different rate providers
 * Allows easy extension with new rate providers (e.g., NBU, PrivatBank, etc.)
 * This pattern enables runtime selection of different rate sources
 */
export interface IRateProviderStrategy {
  /**
   * Fetches exchange rates from the provider
   * @returns Promise resolving to an array of Rate objects
   */
  fetchRates(): Promise<Rate[]>;

  /**
   * Gets the name/identifier of the provider
   */
  getName(): string;
}

