import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { MonobankService } from './monobank.service';

@Module({
  imports: [HttpModule],
  providers: [MonobankService],
  exports: [MonobankService],
})
export class MonobankModule {}

