import { Module, Global } from '@nestjs/common';
import { CacheService } from './cache.service';

/**
 * Global cache module providing Redis caching functionality
 * Made global so it can be used across all modules
 */
@Global()
@Module({
  providers: [CacheService],
  exports: [CacheService],
})
export class CacheModule {}

