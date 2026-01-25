import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException } from '@nestjs/common';
import { CurrencyConversionService } from './currency-conversion.service';
import { ConversionStrategyService } from './strategies/conversion-strategy.service';
import { Rate } from './interfaces/rate.interface';
import { IRatesRepository } from './interfaces/rates.repository.interface';

/**
 * Unit tests for CurrencyConversionService
 *
 * Testing Strategy: Isolated Component Testing
 */
describe('CurrencyConversionService', () => {
  let service: CurrencyConversionService;
  let ratesRepository: jest.Mocked<IRatesRepository>;
  let conversionStrategyService: jest.Mocked<ConversionStrategyService>;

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
  ];

  beforeEach(async () => {
    const mockRatesRepository = {
      fetchRates: jest.fn(),
    };

    const mockConversionStrategyService = {
      convert: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CurrencyConversionService,
        {
          provide: 'IRatesRepository',
          useValue: mockRatesRepository,
        },
        {
          provide: ConversionStrategyService,
          useValue: mockConversionStrategyService,
        },
      ],
    }).compile();

    service = module.get<CurrencyConversionService>(CurrencyConversionService);
    ratesRepository = module.get('IRatesRepository');
    conversionStrategyService = module.get(ConversionStrategyService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('convert', () => {
    it('should return the same amount when converting from and to the same currency', async () => {
      const result = await service.convert('USD', 'USD', 100.123);

      expect(result).toEqual({
        from: 'USD',
        to: 'USD',
        amount: 100.123,
        result: 100.12, // Rounded to 2 decimal places
      });
      expect(ratesRepository.fetchRates).not.toHaveBeenCalled();
      expect(conversionStrategyService.convert).not.toHaveBeenCalled();
    });

    it('should round to 2 decimal places for same currency conversion', async () => {
      const result = await service.convert('EUR', 'EUR', 100.999);

      expect(result.result).toBe(101.0);
    });

    it('should fetch rates and use strategy service for different currencies', async () => {
      ratesRepository.fetchRates.mockResolvedValue(mockRates);
      conversionStrategyService.convert.mockReturnValue(92.5);

      const result = await service.convert('USD', 'EUR', 100);

      expect(ratesRepository.fetchRates).toHaveBeenCalledTimes(1);
      expect(conversionStrategyService.convert).toHaveBeenCalledWith(
        'USD',
        'EUR',
        100,
        mockRates,
      );
      expect(result).toEqual({
        from: 'USD',
        to: 'EUR',
        amount: 100,
        result: 92.5,
      });
    });

    it('should round the converted amount to 2 decimal places', async () => {
      ratesRepository.fetchRates.mockResolvedValue(mockRates);
      conversionStrategyService.convert.mockReturnValue(92.56789);

      const result = await service.convert('USD', 'EUR', 100);

      expect(result.result).toBe(92.57);
    });

    it('should handle zero amount conversion', async () => {
      ratesRepository.fetchRates.mockResolvedValue(mockRates);
      conversionStrategyService.convert.mockReturnValue(0);

      const result = await service.convert('USD', 'EUR', 0.01);

      expect(result.result).toBe(0);
    });

    it('should handle large amounts', async () => {
      ratesRepository.fetchRates.mockResolvedValue(mockRates);
      conversionStrategyService.convert.mockReturnValue(1000000.5);

      const result = await service.convert('USD', 'EUR', 1000000);

      expect(result.result).toBe(1000000.5);
    });

    it('should propagate errors from rates repository', async () => {
      const error = new Error('Failed to fetch rates');
      ratesRepository.fetchRates.mockRejectedValue(error);

      await expect(service.convert('USD', 'EUR', 100)).rejects.toThrow(
        'Failed to fetch rates',
      );
    });

    it('should propagate errors from conversion strategy', async () => {
      ratesRepository.fetchRates.mockResolvedValue(mockRates);
      const error = new BadRequestException('No conversion strategy available');
      conversionStrategyService.convert.mockImplementation(() => {
        throw error;
      });

      await expect(service.convert('USD', 'EUR', 100)).rejects.toThrow(
        BadRequestException,
      );
    });
  });
});
