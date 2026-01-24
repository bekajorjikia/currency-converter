import { Rate } from '../interfaces/rate.interface';

/**
 * Repository interface for fetching exchange rates
 * Implements Repository Pattern to abstract data access layer
 */
export interface IRatesRepository {
  /**
   * Fetches exchange rates from the data source
   * @returns Promise resolving to an array of Rate objects
   */
  fetchRates(): Promise<Rate[]>;
}

