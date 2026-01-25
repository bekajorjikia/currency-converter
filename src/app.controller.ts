import { Controller, Post, Body, HttpCode } from '@nestjs/common';
import { CurrencyConversionService } from './currency-conversion/currency-conversion.service';
import { ConvertCurrencyDto } from './dto/convert-currency.dto';
import { ConversionResultDto } from './dto/conversion-result.dto';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBody,
} from '@nestjs/swagger';

@ApiTags('Currency Converter')
@Controller()
export class AppController {
  constructor(
    private readonly currencyConversionService: CurrencyConversionService,
  ) {}

  @Post('convert')
  @HttpCode(200)
  @ApiOperation({ summary: 'Convert currency from one to another' })
  @ApiBody({ type: ConvertCurrencyDto })
  @ApiResponse({
    status: 200,
    description: 'Currency converted successfully',
    type: ConversionResultDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid request or rate not found',
  })
  @ApiResponse({
    status: 502,
    description: 'Monobank API unavailable',
  })
  @ApiResponse({
    status: 504,
    description: 'Request timeout',
  })
  async convertCurrency(
    @Body() dto: ConvertCurrencyDto,
  ): Promise<ConversionResultDto> {
    return await this.currencyConversionService.convert(
      dto.from,
      dto.to,
      dto.amount,
    );
  }
}
