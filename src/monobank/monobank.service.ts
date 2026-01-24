import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import axiosRetry from 'axios-retry';
import { MonobankApiException } from '../common/exceptions/monobank-api.exception';

export interface MonobankRate {
  currencyCodeA: number;
  currencyCodeB: number;
  date: number;
  rateBuy?: number;
  rateSell?: number;
  rateCross?: number;
}

@Injectable()
export class MonobankService {
  private readonly logger = new Logger(MonobankService.name);
  private readonly apiUrl: string;

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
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
          `Monobank API retry attempt ${retryCount}: ${error.message}`,
        );
      },
    });
  }

  async fetchExchangeRates(): Promise<MonobankRate[]> {
    try {
      const response = await firstValueFrom(
        this.httpService.get<MonobankRate[]>(this.apiUrl, {
          timeout: 5000,
          headers: {
            'User-Agent': 'Currency-Converter/1.0',
          },
        }),
      );

      if (!response.data || !Array.isArray(response.data)) {
        throw new MonobankApiException(
          'Invalid response format from Monobank API',
        );
      }

      return response.data;
    } catch (error) {
      // If it's already a MonobankApiException, re-throw it
      if (error instanceof MonobankApiException) {
        throw error;
      }

      // For other errors (network, timeout, invalid response, etc.), wrap in MonobankApiException
      // Error logging is handled by the global exception filter
      throw new MonobankApiException(
        'Unable to fetch exchange rates from Monobank API. Please try again later.',
        error instanceof Error ? error : new Error(String(error)),
      );
    }
  }
}

