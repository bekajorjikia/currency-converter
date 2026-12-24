import { Injectable, Logger } from '@nestjs/common';
import { IRatesRepository } from '../interfaces/rates.repository.interface';
import { Rate } from '../interfaces/rate.interface';
import { MonobankService } from '../../monobank/monobank.service';
import { MonobankRate } from '../../monobank/interfaces/monobank-rate.interface';
import { CURRENCY_CODE_MAP } from '../constants/currency-code.map';
import { CacheService } from '../../common/services/cache.service';
import { isValidRate } from '../helpers/rate.helper';

/**
 * Monobank implementation of IRatesRepository
 * Fetches exchange rates from Monobank API and converts to internal Rate format
 * Implements cache-aside pattern with Redis caching
 */
@Injectable()
export class MonobankRatesRepository implements IRatesRepository {
  private readonly logger = new Logger(MonobankRatesRepository.name);
  private readonly cacheKey = 'monobank';

  constructor(
    private readonly monobankService: MonobankService,
    private readonly cacheService: CacheService
  ) {}

  // The provider returns the same list for every currency pair. Share an
  // in-flight read within this process, including when Redis is offline.
  private pendingRates?: Promise<Rate[]>;

  fetchRates(): Promise<Rate[]> {
    if (!this.pendingRates) {
      this.pendingRates = this.loadRates().finally(() => {
        this.pendingRates = undefined;
      });
    }
    return this.pendingRates;
  }

  private async loadRates(): Promise<Rate[]> {
    const cached = await this.cacheService.get<Rate[]>(this.cacheKey);
    if (cached) return cached;

    let rates: Rate[];
    try {
      rates = this.mapToInternalFormat(
        await this.monobankService.fetchExchangeRates()
      );
    } catch (error) {
      // Another instance may have populated Redis during provider retries.
      const refreshed = await this.cacheService.get<Rate[]>(this.cacheKey);
      if (refreshed) return refreshed;
      throw error;
    }

    // A failed cache write must not discard a valid provider response.
    this.cacheService.set(this.cacheKey, rates).catch((error) => {
      this.logger.warn('Failed to cache exchange rates', error);
    });
    return rates;
  }

  /**
   * Maps Monobank API response to internal Rate format
   * Calculates midRate: rateCross if available, otherwise (buy+sell)/2
   */
  private mapToInternalFormat(monobankRates: MonobankRate[]): Rate[] {
    const rates: Rate[] = [];

    for (const mbRate of monobankRates) {
      const ccy1 = this.getCurrencyCode(mbRate.currencyCodeA);
      const ccy2 = this.getCurrencyCode(mbRate.currencyCodeB);

      // Skip if currency codes are not recognized
      if (!ccy1 || !ccy2) {
        this.logger.warn(
          `Skipping rate with unrecognized currency codes: ${mbRate.currencyCodeA} -> ${mbRate.currencyCodeB}`
        );
        continue;
      }

      // Calculate midRate
      let midRate: number;
      if (mbRate.rateCross !== undefined) {
        midRate = mbRate.rateCross;
      } else if (
        mbRate.rateBuy !== undefined &&
        mbRate.rateSell !== undefined
      ) {
        midRate = (mbRate.rateBuy + mbRate.rateSell) / 2;
      } else {
        // Skip if no valid rate available
        this.logger.warn(
          `Skipping rate with no valid rate value: ${ccy1} -> ${ccy2}`
        );
        continue;
      }

      // Validate midRate using shared validation function
      if (!isValidRate(midRate)) {
        this.logger.warn(
          `Skipping rate with invalid midRate value: ${ccy1} -> ${ccy2}, midRate: ${midRate}`
        );
        continue;
      }

      // Validate rateBuy and rateSell if they exist (using same validation)
      if (
        (mbRate.rateBuy !== undefined && !isValidRate(mbRate.rateBuy)) ||
        (mbRate.rateSell !== undefined && !isValidRate(mbRate.rateSell))
      ) {
        this.logger.warn(
          `Skipping rate with invalid buy/sell values: ${ccy1} -> ${ccy2}`
        );
        continue;
      }

      rates.push({
        ccy1,
        ccy2,
        rateBuy: mbRate.rateBuy,
        rateSell: mbRate.rateSell,
        rateCross: mbRate.rateCross,
        midRate,
      });
    }

    return rates;
  }

  /**
   * Converts numeric currency code to ISO 4217 code
   */
  private getCurrencyCode(numericCode: number): string | null {
    return CURRENCY_CODE_MAP[numericCode] || null;
  }
}
