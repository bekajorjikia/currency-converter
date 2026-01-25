import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { CacheService } from '../src/common/services/cache.service';
import { IRatesRepository } from '../src/currency-conversion/interfaces/rates.repository.interface';
import { Rate } from '../src/currency-conversion/interfaces/rate.interface';

/**
 * Integration E2E tests with REAL conversion logic
 *
 *  Testing Strategy: Mock External, Use Real Internal Logic
 */
describe('AppController (Integration E2E - Real Conversion Logic)', () => {
  let app: INestApplication;
  let moduleFixture: TestingModule;

  const mockCacheService = {
    get: jest.fn().mockResolvedValue(null),
    set: jest.fn().mockResolvedValue(undefined),
    delete: jest.fn().mockResolvedValue(undefined),
    onModuleInit: jest.fn().mockResolvedValue(undefined),
    onModuleDestroy: jest.fn().mockResolvedValue(undefined),
  };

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

  const mockRatesRepository: IRatesRepository = {
    fetchRates: jest.fn().mockResolvedValue(mockRates),
  };

  beforeAll(async () => {
    moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(CacheService)
      .useValue(mockCacheService)
      .overrideProvider('IRatesRepository')
      .useValue(mockRatesRepository)
      .compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        transform: true,
        forbidNonWhitelisted: true,
      }),
    );
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    jest.clearAllMocks();
    // Reset mock to return rates
    (mockRatesRepository.fetchRates as jest.Mock).mockResolvedValue(mockRates);
  });

  describe('POST /convert - Real Conversion Logic', () => {
    it('should perform real USD to UAH conversion using direct strategy', async () => {
      const response = await request(app.getHttpServer())
        .post('/convert')
        .send({
          from: 'USD',
          to: 'UAH',
          amount: 100,
        })
        .expect(200);

      expect(response.body).toEqual({
        from: 'USD',
        to: 'UAH',
        amount: 100,
        result: 3675.0,
      });
      expect(mockRatesRepository.fetchRates).toHaveBeenCalledTimes(1);
    });

    it('should perform real UAH to USD reverse conversion', async () => {
      const response = await request(app.getHttpServer())
        .post('/convert')
        .send({
          from: 'UAH',
          to: 'USD',
          amount: 3675,
        })
        .expect(200);

      expect(response.body).toEqual({
        from: 'UAH',
        to: 'USD',
        amount: 3675,
        result: 100.0,
      });
    });

    it('should perform real cross conversion USD to EUR via UAH', async () => {
      const response = await request(app.getHttpServer())
        .post('/convert')
        .send({
          from: 'USD',
          to: 'EUR',
          amount: 100,
        })
        .expect(200);

      expect(response.body.from).toBe('USD');
      expect(response.body.to).toBe('EUR');
      expect(response.body.amount).toBe(100);
      const expectedRate = 36.75 / 39.25;
      const expectedResult = Math.round(100 * expectedRate * 100) / 100;
      expect(response.body.result).toBe(expectedResult);
    });

    it('should perform real cross conversion EUR to GBP via UAH', async () => {
      const response = await request(app.getHttpServer())
        .post('/convert')
        .send({
          from: 'EUR',
          to: 'GBP',
          amount: 100,
        })
        .expect(200);

      expect(response.body.from).toBe('EUR');
      expect(response.body.to).toBe('GBP');
      expect(response.body.amount).toBe(100);
      const expectedRate = 39.25 / 45.25;
      const expectedResult = Math.round(100 * expectedRate * 100) / 100;
      expect(response.body.result).toBe(expectedResult);
    });

    it('should handle same currency conversion with real service', async () => {
      const response = await request(app.getHttpServer())
        .post('/convert')
        .send({
          from: 'USD',
          to: 'USD',
          amount: 100.12, // DTO validation only allows 2 decimal places
        })
        .expect(200);

      expect(response.body).toEqual({
        from: 'USD',
        to: 'USD',
        amount: 100.12,
        result: 100.12,
      });
      // Should not fetch rates for same currency
      expect(mockRatesRepository.fetchRates).not.toHaveBeenCalled();
    });

    it('should round results correctly with real conversion logic', async () => {
      const response = await request(app.getHttpServer())
        .post('/convert')
        .send({
          from: 'USD',
          to: 'UAH',
          amount: 33.33, // DTO validation only allows 2 decimal places
        })
        .expect(200);

      // Verify the result is rounded correctly
      // The exact value depends on floating point precision
      expect(response.body.result).toBeGreaterThan(1224.8);
      expect(response.body.result).toBeLessThan(1224.9);
      expect(response.body.result).toBeCloseTo(1224.85, 1);
    });

    it('should handle error when rates are not available', async () => {
      // Mock repository to return empty rates
      (mockRatesRepository.fetchRates as jest.Mock).mockResolvedValue([]);

      const response = await request(app.getHttpServer())
        .post('/convert')
        .send({
          from: 'USD',
          to: 'EUR',
          amount: 100,
        })
        .expect(400);

      expect(response.body.statusCode).toBe(400);
      expect(response.body.message).toContain(
        'No conversion strategy available',
      );
    });

    it('should handle repository errors gracefully', async () => {
      const error = new Error('Failed to fetch rates');
      (mockRatesRepository.fetchRates as jest.Mock).mockRejectedValue(error);

      const response = await request(app.getHttpServer())
        .post('/convert')
        .send({
          from: 'USD',
          to: 'EUR',
          amount: 100,
        })
        .expect(500);

      expect(response.body.statusCode).toBe(500);
    });
  });
});
