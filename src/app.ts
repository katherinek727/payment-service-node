import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import { config, features } from './config';
import { log } from './utils/logger';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import apiRoutes from './routes';

/**
 * Create Express application
 */
export function createApp() {
  const app = express();

  /**
   * Security middleware
   */
  if (features.helmet) {
    app.use(helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          scriptSrc: ["'self'"],
        },
      },
    }));
  }

  /**
   * CORS configuration
   */
  app.use(cors({
    origin: config.isDevelopment ? '*' : process.env.CORS_ORIGIN || '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Signature', 'X-Timestamp', 'X-Nonce'],
    credentials: true,
    maxAge: 86400, // 24 hours
  }));

  /**
   * Compression middleware
   */
  if (features.compression) {
    app.use(compression());
  }

  /**
   * Request parsing
   */
  app.use(express.json({
    limit: '10mb',
    verify: (req: any, res, buf) => {
      req.rawBody = buf; // Store raw body for signature verification
    },
  }));
  
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));

  /**
   * Rate limiting
   */
  if (features.rateLimiting) {
    const limiter = rateLimit({
      windowMs: config.rateLimit.windowMs,
      max: config.rateLimit.maxRequests,
      message: {
        success: false,
        error: {
          code: 'RATE_LIMIT_EXCEEDED',
          message: 'Too many requests, please try again later.',
        },
      },
      standardHeaders: true,
      legacyHeaders: false,
      skipSuccessfulRequests: false,
      keyGenerator: (req) => {
        // Use IP address as key, or API key if available
        return req.ip || req.headers['x-api-key'] as string || 'unknown';
      },
    });

    app.use('/api/', limiter);
  }

  /**
   * Request logging
   */
  if (features.logging) {
    app.use((req, res, next) => {
      const startTime = Date.now();
      
      // Log request
      log.info('Incoming request', {
        method: req.method,
        path: req.path,
        ip: req.ip,
        userAgent: req.get('user-agent'),
        contentType: req.get('content-type'),
      });

      // Log response
      res.on('finish', () => {
        const duration = Date.now() - startTime;
        log.info('Request completed', {
          method: req.method,
          path: req.path,
          statusCode: res.statusCode,
          duration: `${duration}ms`,
          contentLength: res.get('content-length'),
        });
      });

      next();
    });
  }

  /**
   * API routes
   */
  app.use('/api', apiRoutes);

  /**
   * Error handling
   */
  app.use(notFoundHandler);
  app.use(errorHandler);

  /**
   * Graceful shutdown handler
   */
  const gracefulShutdown = () => {
    log.info('Received shutdown signal, closing server...');
    
    // Give connections time to close
    setTimeout(() => {
      process.exit(0);
    }, 1000);
  };

  process.on('SIGTERM', gracefulShutdown);
  process.on('SIGINT', gracefulShutdown);

  log.info('Express application configured successfully');

  return app;
}