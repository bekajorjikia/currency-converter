import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { IConversionStrategy } from '../interfaces/conversion.strategy';
import { Rate } from '../interfaces/rate.interface';

/**
 * Service that manages conversion strategies
 * Implements Strategy Pattern to select the appropriate conversion method
 * Strategies are tried in order until one can handle the conversion
 */
@Injectable()
export class ConversionStrategyService {
  private readonly logger = new Logger(ConversionStrategyService.name);
  private readonly strategies: IConversionStrategy[] = [];

  /**
   * Registers a conversion strategy
   * Strategies are tried in the order they are registered
   * @param strategy The strategy to register
   */
  registerStrategy(strategy: IConversionStrategy): void {
    this.strategies.push(strategy);
    this.logger.debug(`Registered conversion strategy: ${strategy.constructor.name}`);
  }

  /**
   * Converts currency using the first strategy that can handle it
   * @param from Source currency code
   * @param to Target currency code
   * @param amount Amount to convert
   * @param rates Available exchange rates
   * @returns Converted amount
   * @throws BadRequestException if no strategy can handle the conversion
   */
  convert(
    from: string,
    to: string,
    amount: number,
    rates: Rate[],
  ): number {
    // Find the first strategy that can handle this conversion
    const strategy = this.strategies.find((s) =>
      s.canHandle(from, to, rates),
    );

    if (!strategy) {
      throw new BadRequestException(
        `No conversion strategy available for ${from.toUpperCase()} → ${to.toUpperCase()}. Rate not found.`,
      );
    }

    this.logger.debug(
      `Using conversion strategy: ${strategy.constructor.name} for ${from.toUpperCase()} → ${to.toUpperCase()}`,
    );

    return strategy.convert(from, to, amount, rates);
  }
}

