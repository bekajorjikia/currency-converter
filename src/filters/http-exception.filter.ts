import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Request, Response } from 'express';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);
  private readonly isDevelopment: boolean;

  constructor(private readonly configService: ConfigService) {
    this.isDevelopment =
      this.configService.get<string>('nodeEnv') === 'development';
  }

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'Internal server error';
    let error = 'Internal Server Error';
    let originalMessage: string | undefined;

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const exceptionResponse = exception.getResponse();

      if (typeof exceptionResponse === 'string') {
        message = exceptionResponse;
        originalMessage = exceptionResponse;
      } else if (typeof exceptionResponse === 'object') {
        const responseObj = exceptionResponse as {
          message?: string | string[];
          error?: string;
        };
        message =
          typeof responseObj.message === 'string'
            ? responseObj.message
            : Array.isArray(responseObj.message)
              ? responseObj.message.join(', ')
              : message;
        originalMessage = message;
        error = responseObj.error || error;
      }
    } else if (exception instanceof Error) {
      originalMessage = exception.message;
      // Use generic message for 500 errors in production
      // Show detailed information in development
      if (status >= HttpStatus.INTERNAL_SERVER_ERROR && !this.isDevelopment) {
        message = 'An internal server error occurred. Please try again later.';
      } else {
        message = exception.message;
      }

      this.logger.error(
        `Unhandled error: ${exception.message}`,
        exception.stack,
        `${request.method} ${request.url}`,
      );
    }

    // Sanitize path - remove query parameters in production
    const sanitizedPath = this.isDevelopment
      ? request.url
      : request.path || request.url.split('?')[0];

    const errorResponse: {
      statusCode: number;
      timestamp: string;
      path: string;
      method: string;
      message: string;
      error: string;
      stack?: string;
    } = {
      statusCode: status,
      timestamp: new Date().toISOString(),
      path: sanitizedPath,
      method: request.method,
      message,
      error,
    };

    // Add stack trace in development (only for 500+ errors)
    if (
      this.isDevelopment &&
      status >= HttpStatus.INTERNAL_SERVER_ERROR &&
      exception instanceof Error
    ) {
      errorResponse.stack = exception.stack;
    }

    // Log the error
    if (status >= HttpStatus.INTERNAL_SERVER_ERROR) {
      this.logger.error(
        `${request.method} ${request.url} - ${status} - ${originalMessage || message}`,
        exception instanceof Error ? exception.stack : undefined,
      );
    } else {
      this.logger.warn(
        `${request.method} ${request.url} - ${status} - ${message}`,
      );
    }

    response.status(status).json(errorResponse);
  }
}

