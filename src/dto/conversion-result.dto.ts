import { ApiProperty } from '@nestjs/swagger';

export class ConversionResultDto {
  @ApiProperty({
    description: 'Source currency code',
    example: 'USD',
  })
  from: string;

  @ApiProperty({
    description: 'Target currency code',
    example: 'EUR',
  })
  to: string;

  @ApiProperty({
    description: 'Original amount to convert',
    example: 100,
  })
  amount: number;

  @ApiProperty({
    description: 'Converted amount result',
    example: 92.5,
  })
  result: number;
}

