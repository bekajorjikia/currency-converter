import { Injectable, Logger } from '@nestjs/common';
import { IRateProviderStrategy } from './rate-provider.strategy';
import { Rate } from '../interfaces/rate.interface';

/**
 * Service that manages rate provider strategies
 * Implements Strategy Pattern to allow switching between different providers at runtime
 * This enables easy extension with new rate providers without modifying existing code
 */
@Injectable()
export class RateProviderService {
  private readonly logger = new Logger(RateProviderService.name);
  private readonly strategies: Map<string, IRateProviderStrategy> = new Map();
  private defaultStrategy: IRateProviderStrategy;

  /**
   * Registers a rate provider strategy
   * @param strategy The strategy implementation to register
   */
  registerStrategy(strategy: IRateProviderStrategy): void {
    this.strategies.set(strategy.getName(), strategy);
    this.logger.log(`Registered rate provider strategy: ${strategy.getName()}`);

    // Set as default if it's the first one
    if (!this.defaultStrategy) {
      this.defaultStrategy = strategy;
      this.logger.log(`Set ${strategy.getName()} as default rate provider`);
    }
  }

  /**
   * Sets the default rate provider strategy
   * @param providerName Name of the provider to set as default
   * @throws Error if provider not found
   */
  setDefaultStrategy(providerName: string): void {
    const strategy = this.strategies.get(providerName);
    if (!strategy) {
      throw new Error(`Rate provider strategy '${providerName}' not found`);
    }
    this.defaultStrategy = strategy;
    this.logger.log(`Changed default rate provider to: ${providerName}`);
  }

  /**
   * Fetches rates using the specified provider or default strategy
   * @param providerName Optional provider name. If not provided, uses default strategy
   * @returns Promise resolving to an array of Rate objects
   * @throws Error if provider not found or no default strategy set
   */
  async fetchRates(providerName?: string): Promise<Rate[]> {
    const strategy = providerName
      ? this.strategies.get(providerName)
      : this.defaultStrategy;

    if (!strategy) {
      throw new Error(
        providerName
          ? `Rate provider '${providerName}' not found`
          : 'No default rate provider strategy set',
      );
    }

    this.logger.debug(`Fetching rates using provider: ${strategy.getName()}`);
    return await strategy.fetchRates();
  }

  /**
   * Gets list of available provider names
   * @returns Array of provider names
   */
  getAvailableProviders(): string[] {
    return Array.from(this.strategies.keys());
  }
}

