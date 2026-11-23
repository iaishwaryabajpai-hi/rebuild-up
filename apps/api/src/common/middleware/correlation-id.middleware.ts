import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { randomUUID } from 'crypto';

/**
 * Correlation ID Middleware
 *
 * Generates or preserves a unique X-Correlation-ID header on every request.
 * This ID is propagated through logs and downstream services for end-to-end
 * request tracing (Spec §41 analytics + Spec §42 security threat model).
 *
 * If the incoming request already has a correlation ID (e.g., from a gateway),
 * it is preserved. Otherwise, a new UUID v4 is generated.
 */
@Injectable()
export class CorrelationIdMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction) {
    const correlationId =
      (req.headers['x-correlation-id'] as string) || randomUUID();

    // Attach to request for downstream use
    req.headers['x-correlation-id'] = correlationId;

    // Echo back in response for client-side tracing
    res.setHeader('X-Correlation-ID', correlationId);

    next();
  }
}
