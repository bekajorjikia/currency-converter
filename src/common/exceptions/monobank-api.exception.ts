import { HttpException, HttpStatus } from '@nestjs/common';

export class MonobankApiException extends HttpException {
  constructor(message: string, cause?: Error) {
    super(
      {
        statusCode: HttpStatus.SERVICE_UNAVAILABLE,
        message,
        error: 'Service Unavailable',
      },
      HttpStatus.SERVICE_UNAVAILABLE,
      { cause },
    );
  }
}

