import { Injectable } from '@nestjs/common';
import { IRateProviderStrategy } from './rate-provider.strategy';
import { Rate } from '../interfaces/rate.interface';
import type { IRatesRepository } from '../repositories/rates.repository.interface';
import { Inject } from '@nestjs/common';

/**
 * Monobank implementation of rate provider strategy
 * Uses Repository Pattern internally to fetch rates
 * This demonstrates Strategy Pattern: different providers can be swapped at runtime
 */
@Injectable()
export class MonobankRateProviderStrategy implements IRateProviderStrategy {
  constructor(
    @Inject('IRatesRepository')
    private readonly ratesRepository: IRatesRepository,
  ) {}

  async fetchRates(): Promise<Rate[]> {
    return await this.ratesRepository.fetchRates();
  }

  getName(): string {
    return 'monobank';
  }
}

