import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Logger,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { Request, Response } from 'express';

/**
 * Structured Request Logging Interceptor
 *
 * Logs every HTTP request/response with:
 * - Method, path, status code, duration
 * - Correlation ID (from CorrelationIdMiddleware)
 * - User agent and IP
 *
 * Sensitive fields (passwords, tokens, secrets) are redacted from logs.
 * Output is structured JSON for log aggregation tools (Spec §41).
 */
@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('HTTP');

  /** Fields to redact from request body logging */
  private static readonly REDACTED_FIELDS = new Set([
    'password',
    'passwordHash',
    'token',
    'refreshToken',
    'secret',
    'mfaSecret',
    'accessToken',
    'authorization',
  ]);

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const httpCtx = context.switchToHttp();
    const req = httpCtx.getRequest<Request>();
    const startTime = Date.now();

    const correlationId = req.headers['x-correlation-id'] as string;
    const method = req.method;
    const path = req.originalUrl;
    const userAgent = req.get('user-agent') || '-';
    const ip = req.ip;

    return next.handle().pipe(
      tap({
        next: () => {
          const res = httpCtx.getResponse<Response>();
          const duration = Date.now() - startTime;

          this.logger.log(
            JSON.stringify({
              correlationId,
              method,
              path,
              statusCode: res.statusCode,
              duration: `${duration}ms`,
              ip,
              userAgent,
            }),
          );
        },
        error: (error) => {
          const duration = Date.now() - startTime;

          this.logger.error(
            JSON.stringify({
              correlationId,
              method,
              path,
              statusCode: error.status || 500,
              duration: `${duration}ms`,
              ip,
              userAgent,
              error: error.message,
            }),
          );
        },
      }),
    );
  }

  /**
   * Redacts sensitive fields from an object for safe logging.
   * Used when body logging is explicitly enabled (not default).
   */
  static redactSensitiveFields(obj: Record<string, any>): Record<string, any> {
    if (!obj || typeof obj !== 'object') return obj;

    const redacted: Record<string, any> = {};
    for (const [key, value] of Object.entries(obj)) {
      if (LoggingInterceptor.REDACTED_FIELDS.has(key)) {
        redacted[key] = '[REDACTED]';
      } else if (typeof value === 'object' && value !== null) {
        redacted[key] = LoggingInterceptor.redactSensitiveFields(value);
      } else {
        redacted[key] = value;
      }
    }
    return redacted;
  }
}
