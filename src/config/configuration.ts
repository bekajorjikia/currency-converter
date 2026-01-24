export interface RedisConfig {
  host: string;
  port: number;
}

export interface CacheConfig {
  ratesTtlSeconds: number;
}

export interface MonobankConfig {
  url: string;
}

export interface AppConfig {
  port: number;
  nodeEnv: string;
  redis: RedisConfig;
  cache: CacheConfig;
  monobank: MonobankConfig;
}

export default (): AppConfig => ({
  port: parseInt(process.env.PORT || '3000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  redis: {
    host: process.env.REDIS_HOST || 'redis',
    port: parseInt(process.env.REDIS_PORT || '6379', 10),
  },
  cache: {
    ratesTtlSeconds: parseInt(process.env.RATES_TTL_SECONDS || '300', 10),
  },
  monobank: {
    url: process.env.MONOBANK_URL || 'https://api.monobank.ua/bank/currency',
  },
});

