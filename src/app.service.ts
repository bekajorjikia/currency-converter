import { Injectable } from '@nestjs/common';
import { MonobankService } from './monobank/monobank.service';

@Injectable()
export class AppService {
  constructor(private readonly monobankService: MonobankService) {}

  getHello(): string {
    return 'Hello World!';
  }

  async getExchangeRates() {
    return await this.monobankService.fetchExchangeRates();
  }
}
