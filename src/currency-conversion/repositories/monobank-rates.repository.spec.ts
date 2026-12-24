import { Test } from '@nestjs/testing';
import { CacheService } from '../../common/services/cache.service';
import { MonobankService } from '../../monobank/monobank.service';
import { MonobankRatesRepository } from './monobank-rates.repository';

describe('MonobankRatesRepository', () => {
  const cached = [{ ccy1: 'USD', ccy2: 'UAH', rateBuy: 39, rateSell: 41, midRate: 40 }];
  const quotes = [
    { currencyCodeA: 840, currencyCodeB: 980, rateBuy: 39, rateSell: 41 },
  ];
  const provider = { fetchExchangeRates: jest.fn() };
  const cache = { get: jest.fn(), set: jest.fn() };
  let rates: MonobankRatesRepository;

  beforeEach(async () => {
    jest.resetAllMocks();
    cache.get.mockResolvedValue(null);
    cache.set.mockResolvedValue(undefined);
    provider.fetchExchangeRates.mockResolvedValue(quotes);
    const module = await Test.createTestingModule({
      providers: [
        MonobankRatesRepository,
        { provide: CacheService, useValue: cache },
        { provide: MonobankService, useValue: provider },
      ],
    }).compile();
    rates = module.get(MonobankRatesRepository);
  });

  it('serves a cache hit without calling the provider', async () => {
    cache.get.mockResolvedValueOnce(cached);
    await expect(rates.fetchRates()).resolves.toEqual(cached);
    expect(provider.fetchExchangeRates).not.toHaveBeenCalled();
  });

  it('shares one provider request across concurrent cache misses', async () => {
    const results = await Promise.all(
      Array.from({ length: 10 }, () => rates.fetchRates())
    );
    expect(results).toEqual(Array(10).fill(cached));
    expect(provider.fetchExchangeRates).toHaveBeenCalledTimes(1);
    expect(cache.set).toHaveBeenCalledWith('monobank', cached);
  });

  it('rechecks Redis when the provider fails', async () => {
    cache.get.mockResolvedValueOnce(null).mockResolvedValueOnce(cached);
    provider.fetchExchangeRates.mockRejectedValueOnce(new Error('offline'));
    await expect(rates.fetchRates()).resolves.toEqual(cached);
    expect(cache.get).toHaveBeenCalledTimes(2);
  });

  it('releases a failed request so the next caller can retry', async () => {
    const offline = new Error('offline');
    provider.fetchExchangeRates.mockRejectedValueOnce(offline);
    await expect(rates.fetchRates()).rejects.toBe(offline);
    await expect(rates.fetchRates()).resolves.toEqual(cached);
    expect(provider.fetchExchangeRates).toHaveBeenCalledTimes(2);
  });

  it('returns a valid response even if the cache write fails', async () => {
    cache.set.mockRejectedValueOnce(new Error('Redis unavailable'));
    await expect(rates.fetchRates()).resolves.toEqual(cached);
  });
});
