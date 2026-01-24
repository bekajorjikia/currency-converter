import { IsString, Length, IsNumber, Min, Matches } from 'class-validator';
import { Transform } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

export class ConvertCurrencyDto {
  @ApiProperty({
    description: 'Source currency code (ISO 4217, 3 letters)',
    example: 'USD',
    minLength: 3,
    maxLength: 3,
  })
  @IsString({ message: 'from must be a string' })
  @Length(3, 3, { message: 'from must be exactly 3 letters' })
  @Matches(/^[A-Z]{3}$/, {
    message: 'from must be a valid 3-letter uppercase currency code',
  })
  @Transform(({ value }) => (value as string)?.toUpperCase())
  from: string;

  @ApiProperty({
    description: 'Target currency code (ISO 4217, 3 letters)',
    example: 'EUR',
    minLength: 3,
    maxLength: 3,
  })
  @IsString({ message: 'to must be a string' })
  @Length(3, 3, { message: 'to must be exactly 3 letters' })
  @Matches(/^[A-Z]{3}$/, {
    message: 'to must be a valid 3-letter uppercase currency code',
  })
  @Transform(({ value }) => (value as string)?.toUpperCase())
  to: string;

  @ApiProperty({
    description: 'Amount to convert',
    example: 100.5,
    minimum: 0.01,
  })
  @IsNumber({}, { message: 'amount must be a number' })
  @Min(0.01, { message: 'amount must be greater than 0' })
  amount: number;
}

