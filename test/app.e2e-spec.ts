import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { CurrencyConversionService } from '../src/currency-conversion/currency-conversion.service';
import { ConversionResultDto } from '../src/dto/conversion-result.dto';
import { CacheService } from '../src/common/services/cache.service';

/**
 * E2E tests for API endpoints
 *
 * Testing Strategy: Test API Layer (Validation, Routing)
 */
describe('AppController (e2e)', () => {
  let app: INestApplication;
  let currencyConversionService: CurrencyConversionService;

  const mockCacheService = {
    get: jest.fn().mockResolvedValue(null),
    set: jest.fn().mockResolvedValue(undefined),
    delete: jest.fn().mockResolvedValue(undefined),
    onModuleInit: jest.fn().mockResolvedValue(undefined),
    onModuleDestroy: jest.fn().mockResolvedValue(undefined),
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(CacheService)
      .useValue(mockCacheService)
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

    currencyConversionService = moduleFixture.get<CurrencyConversionService>(
      CurrencyConversionService,
    );
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  afterAll(async () => {
    await app.close();
  });

  describe('POST /convert', () => {
    it('should convert currency successfully', async () => {
      const mockResult: ConversionResultDto = {
        from: 'USD',
        to: 'EUR',
        amount: 100,
        result: 92.5,
      };

      jest
        .spyOn(currencyConversionService, 'convert')
        .mockResolvedValue(mockResult);

      const response = await request(app.getHttpServer())
        .post('/convert')
        .send({
          from: 'USD',
          to: 'EUR',
          amount: 100,
        })
        .expect(200);

      expect(response.body).toEqual(mockResult);
      expect(currencyConversionService.convert).toHaveBeenCalledWith(
        'USD',
        'EUR',
        100,
      );
    });

    it('should transform currency codes to uppercase', async () => {
      const mockResult: ConversionResultDto = {
        from: 'USD',
        to: 'EUR',
        amount: 50,
        result: 46.25,
      };

      jest
        .spyOn(currencyConversionService, 'convert')
        .mockResolvedValue(mockResult);

      await request(app.getHttpServer())
        .post('/convert')
        .send({
          from: 'usd',
          to: 'eur',
          amount: 50,
        })
        .expect(200);

      expect(currencyConversionService.convert).toHaveBeenCalledWith(
        'USD',
        'EUR',
        50,
      );
    });

    it('should return 400 for invalid currency code (too short)', async () => {
      await request(app.getHttpServer())
        .post('/convert')
        .send({
          from: 'US',
          to: 'EUR',
          amount: 100,
        })
        .expect(400);
    });

    it('should return 400 for invalid currency code (too long)', async () => {
      await request(app.getHttpServer())
        .post('/convert')
        .send({
          from: 'USDD',
          to: 'EUR',
          amount: 100,
        })
        .expect(400);
    });

    it('should return 400 for invalid currency code (non-alphabetic)', async () => {
      await request(app.getHttpServer())
        .post('/convert')
        .send({
          from: 'US1',
          to: 'EUR',
          amount: 100,
        })
        .expect(400);
    });

    it('should return 400 for missing from field', async () => {
      await request(app.getHttpServer())
        .post('/convert')
        .send({
          to: 'EUR',
          amount: 100,
        })
        .expect(400);
    });

    it('should return 400 for missing to field', async () => {
      await request(app.getHttpServer())
        .post('/convert')
        .send({
          from: 'USD',
          amount: 100,
        })
        .expect(400);
    });

    it('should return 400 for missing amount field', async () => {
      await request(app.getHttpServer())
        .post('/convert')
        .send({
          from: 'USD',
          to: 'EUR',
        })
        .expect(400);
    });

    it('should return 400 for negative amount', async () => {
      await request(app.getHttpServer())
        .post('/convert')
        .send({
          from: 'USD',
          to: 'EUR',
          amount: -10,
        })
        .expect(400);
    });

    it('should return 400 for zero amount', async () => {
      await request(app.getHttpServer())
        .post('/convert')
        .send({
          from: 'USD',
          to: 'EUR',
          amount: 0,
        })
        .expect(400);
    });

    it('should return 400 for amount with more than 2 decimal places', async () => {
      await request(app.getHttpServer())
        .post('/convert')
        .send({
          from: 'USD',
          to: 'EUR',
          amount: 100.123,
        })
        .expect(400);
    });

    it('should return 400 for non-numeric amount', async () => {
      await request(app.getHttpServer())
        .post('/convert')
        .send({
          from: 'USD',
          to: 'EUR',
          amount: 'not-a-number',
        })
        .expect(400);
    });

    it('should handle same currency conversion', async () => {
      const mockResult: ConversionResultDto = {
        from: 'USD',
        to: 'USD',
        amount: 100.5,
        result: 100.5,
      };

      jest
        .spyOn(currencyConversionService, 'convert')
        .mockResolvedValue(mockResult);

      const response = await request(app.getHttpServer())
        .post('/convert')
        .send({
          from: 'USD',
          to: 'USD',
          amount: 100.5,
        })
        .expect(200);

      expect(response.body).toEqual(mockResult);
    });

    it('should handle service errors gracefully', async () => {
      // Note: This test intentionally throws an error to verify error handling.
      // The error log in the console is expected and indicates the error filter is working.
      jest
        .spyOn(currencyConversionService, 'convert')
        .mockRejectedValue(new Error('Rate not found'));

      await request(app.getHttpServer())
        .post('/convert')
        .send({
          from: 'USD',
          to: 'EUR',
          amount: 100,
        })
        .expect(500);
    });

    it('should accept valid amount with 2 decimal places', async () => {
      const mockResult: ConversionResultDto = {
        from: 'USD',
        to: 'EUR',
        amount: 100.99,
        result: 93.42,
      };

      jest
        .spyOn(currencyConversionService, 'convert')
        .mockResolvedValue(mockResult);

      await request(app.getHttpServer())
        .post('/convert')
        .send({
          from: 'USD',
          to: 'EUR',
          amount: 100.99,
        })
        .expect(200);
    });
  });
});
