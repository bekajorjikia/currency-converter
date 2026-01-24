import { Controller, Get } from '@nestjs/common';
import { AppService } from './app.service';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';

@ApiTags('Currency Converter')
@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  getHello(): string {
    return this.appService.getHello();
  }

  @Get('rates')
  @ApiOperation({ summary: 'Fetch exchange rates from Monobank API' })
  @ApiResponse({
    status: 200,
    description: 'Exchange rates fetched successfully',
  })
  @ApiResponse({
    status: 500,
    description: 'Failed to fetch exchange rates',
  })
  async getExchangeRates() {
    return await this.appService.getExchangeRates();
  }
}
