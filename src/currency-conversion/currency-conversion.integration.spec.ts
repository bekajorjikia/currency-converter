import { Test, TestingModule } from '@nestjs/testing';
import { CurrencyConversionService } from './currency-conversion.service';
import { ConversionStrategyService } from './strategies/conversion-strategy.service';
import { DirectConversionStrategy } from './strategies/direct-conversion.strategy';
import { CrossConversionStrategy } from './strategies/cross-conversion.strategy';
import { Rate } from './interfaces/rate.interface';
import { IRatesRepository } from './interfaces/rates.repository.interface';

/**
 * Integration tests for CurrencyConversionService
 *
 *  Testing Strategy: Mock External, Use Real Internal Logic
 */
describe('CurrencyConversionService (Integration)', () => {
  let service: CurrencyConversionService;
  let ratesRepository: jest.Mocked<IRatesRepository>;
  let conversionStrategyService: ConversionStrategyService;

  // Mock rates that simulate real Monobank API response
  const mockRates: Rate[] = [
    {
      ccy1: 'USD',
      ccy2: 'UAH',
      rateBuy: 36.5,
      rateSell: 37.0,
      midRate: 36.75,
    },
    {
      ccy1: 'EUR',
      ccy2: 'UAH',
      rateBuy: 39.0,
      rateSell: 39.5,
      midRate: 39.25,
    },
    {
      ccy1: 'GBP',
      ccy2: 'UAH',
      rateBuy: 45.0,
      rateSell: 45.5,
      midRate: 45.25,
    },
  ];

  beforeEach(async () => {
    const mockRatesRepository = {
      fetchRates: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CurrencyConversionService,
        ConversionStrategyService,
        DirectConversionStrategy,
        CrossConversionStrategy,
        {
          provide: 'IRatesRepository',
          useValue: mockRatesRepository,
        },
      ],
    }).compile();

    service = module.get<CurrencyConversionService>(CurrencyConversionService);
    ratesRepository = module.get('IRatesRepository');
    conversionStrategyService = module.get<ConversionStrategyService>(
      ConversionStrategyService,
    );

    // Register strategies manually (normally done in module's onModuleInit)
    const directStrategy = module.get<DirectConversionStrategy>(
      DirectConversionStrategy,
    );
    const crossStrategy = module.get<CrossConversionStrategy>(
      CrossConversionStrategy,
    );
    conversionStrategyService.registerStrategy(directStrategy);
    conversionStrategyService.registerStrategy(crossStrategy);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('convert - Real service with mocked rates', () => {
    it('should convert same currency and return rounded amount', async () => {
      const result = await service.convert('USD', 'USD', 100.123);

      expect(result).toEqual({
        from: 'USD',
        to: 'USD',
        amount: 100.123,
        result: 100.12, // Rounded to 2 decimal places
      });
      expect(ratesRepository.fetchRates).not.toHaveBeenCalled();
    });

    it('should use cross conversion strategy when direct rate does not exist', async () => {
      ratesRepository.fetchRates.mockResolvedValue(mockRates);

      const result = await service.convert('USD', 'EUR', 100);

      expect(ratesRepository.fetchRates).toHaveBeenCalledTimes(1);

      const expectedRate = 36.75 / 39.25;
      const expectedResult = Math.round(100 * expectedRate * 100) / 100;

      expect(result.from).toBe('USD');
      expect(result.to).toBe('EUR');
      expect(result.amount).toBe(100);
      expect(result.result).toBe(expectedResult);
    });

    it('should correctly convert USD to UAH using direct rate', async () => {
      ratesRepository.fetchRates.mockResolvedValue(mockRates);

      const result = await service.convert('USD', 'UAH', 100);

      expect(ratesRepository.fetchRates).toHaveBeenCalledTimes(1);
      expect(result.from).toBe('USD');
      expect(result.to).toBe('UAH');
      expect(result.amount).toBe(100);
      expect(result.result).toBe(3675.0);
    });

    it('should correctly convert EUR to UAH using direct rate', async () => {
      ratesRepository.fetchRates.mockResolvedValue(mockRates);

      const result = await service.convert('EUR', 'UAH', 50);

      expect(result.from).toBe('EUR');
      expect(result.to).toBe('UAH');
      expect(result.amount).toBe(50);
      expect(result.result).toBe(1962.5);
    });

    it('should correctly convert UAH to USD (reverse conversion)', async () => {
      ratesRepository.fetchRates.mockResolvedValue(mockRates);

      const result = await service.convert('UAH', 'USD', 3675);

      expect(ratesRepository.fetchRates).toHaveBeenCalledTimes(1);
      expect(result.from).toBe('UAH');
      expect(result.to).toBe('USD');
      expect(result.amount).toBe(3675);
      expect(result.result).toBe(100.0);
    });

    it('should correctly convert EUR to GBP using cross conversion via UAH', async () => {
      ratesRepository.fetchRates.mockResolvedValue(mockRates);

      const result = await service.convert('EUR', 'GBP', 100);

      expect(ratesRepository.fetchRates).toHaveBeenCalledTimes(1);

      const expectedRate = 39.25 / 45.25;
      const expectedResult = Math.round(100 * expectedRate * 100) / 100;

      expect(result.from).toBe('EUR');
      expect(result.to).toBe('GBP');
      expect(result.amount).toBe(100);
      expect(result.result).toBe(expectedResult);
    });

    it('should round results to 2 decimal places correctly', async () => {
      ratesRepository.fetchRates.mockResolvedValue(mockRates);

      const result = await service.convert('USD', 'UAH', 33.333);

      expect(result.result).toBe(1224.99);
    });

    it('should handle very small amounts', async () => {
      ratesRepository.fetchRates.mockResolvedValue(mockRates);

      const result = await service.convert('USD', 'UAH', 0.01);

      expect(result.result).toBeGreaterThan(0);
      expect(result.result).toBe(0.37);
    });

    it('should throw BadRequestException when rates are not available for conversion', async () => {
      ratesRepository.fetchRates.mockResolvedValue(mockRates);

      // Try to convert to a currency that doesn't exist in rates
      await expect(service.convert('USD', 'XXX', 100)).rejects.toThrow(
        'No conversion strategy available',
      );
    });

    it('should throw error when rates repository fails', async () => {
      const error = new Error('Failed to fetch rates');
      ratesRepository.fetchRates.mockRejectedValue(error);

      await expect(service.convert('USD', 'EUR', 100)).rejects.toThrow(
        'Failed to fetch rates',
      );
    });
  });
});
