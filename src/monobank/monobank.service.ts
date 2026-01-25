import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import axiosRetry from 'axios-retry';
import CircuitBreaker from 'opossum';
import { MonobankApiException } from '../common/exceptions/monobank-api.exception';
import { MonobankRate } from './interfaces/monobank-rate.interface';

@Injectable()
export class MonobankService {
  private readonly logger = new Logger(MonobankService.name);
  private readonly apiUrl: string;
  private readonly circuitBreaker: CircuitBreaker;

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService
  ) {
    const url = this.configService.get<string>('monobank.url');
    if (!url) {
      this.logger.error('Monobank API URL is not configured');
      throw new Error('Monobank API URL is not configured');
    }
    this.apiUrl = url;

    // Configure axios retry
    axiosRetry(this.httpService.axiosRef, {
      retries: 3,
      retryDelay: axiosRetry.exponentialDelay,
      retryCondition: (error) => {
        return (
          axiosRetry.isNetworkOrIdempotentRequestError(error) ||
          (error.response?.status !== undefined && error.response.status >= 500)
        );
      },
      onRetry: (retryCount, error) => {
        this.logger.warn(
          `Monobank API retry attempt ${retryCount}: ${error.message}`
        );
      },
    });

    // Configure Circuit Breaker
    // Opens after 50% of requests fail within the rolling window, resets after 30 seconds
    const circuitBreakerOptions = {
      timeout: 6000, // 6 seconds timeout (slightly higher than axios timeout to allow request to complete or timeout first)
      errorThresholdPercentage: 50, // Open circuit after 50% of requests fail
      resetTimeout: 30000, // Try again after 30 seconds
      rollingCountTimeout: 60000, // Count failures over 60 seconds
      rollingCountBuckets: 10, // 10 buckets for rolling window
      name: 'MonobankAPI',
    };

    this.circuitBreaker = new CircuitBreaker(
      this.fetchExchangeRatesInternal.bind(this),
      circuitBreakerOptions
    );

    // Circuit Breaker event handlers
    this.circuitBreaker.on('open', () => {
      this.logger.error('Circuit breaker opened - Monobank API is unavailable');
    });

    this.circuitBreaker.on('halfOpen', () => {
      this.logger.log('Circuit breaker half-open - testing Monobank API');
    });

    this.circuitBreaker.on('close', () => {
      this.logger.log('Circuit breaker closed - Monobank API is healthy');
    });

    this.circuitBreaker.on('failure', (error) => {
      this.logger.warn('Circuit breaker recorded failure:', error.message);
    });
  }

  /**
   * Fetches exchange rates from Monobank API
   * Protected by Circuit Breaker pattern to prevent cascading failures
   */
  async fetchExchangeRates(): Promise<MonobankRate[]> {
    try {
      return await this.circuitBreaker.fire();
    } catch (error) {
      // Circuit breaker errors
      if (
        error &&
        typeof error === 'object' &&
        'name' in error &&
        (error as { name?: string }).name === 'CircuitBreakerOpenError'
      ) {
        throw new MonobankApiException(
          'Monobank API is currently unavailable. Please try again later.'
        );
      }

      // If it's already a MonobankApiException, re-throw it
      if (error instanceof MonobankApiException) {
        throw error;
      }

      // For other errors (network, timeout, invalid response, etc.), wrap in MonobankApiException
      // Error logging is handled by the global exception filter
      throw new MonobankApiException(
        'Unable to fetch exchange rates from Monobank API. Please try again later.',
        error instanceof Error ? error : new Error(String(error))
      );
    }
  }

  /**
   * Internal method that performs the actual API call
   * Wrapped by Circuit Breaker
   */
  private async fetchExchangeRatesInternal(): Promise<MonobankRate[]> {
    const response = await firstValueFrom(
      this.httpService.get<MonobankRate[]>(this.apiUrl, {
        timeout: 5000,
        headers: {
          'User-Agent': 'Currency-Converter/1.0',
        },
      })
    );

    if (!response.data || !Array.isArray(response.data)) {
      throw new MonobankApiException(
        'Invalid response format from Monobank API'
      );
    }

    return response.data;
  }
}
