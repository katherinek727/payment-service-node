/**
 * Main configuration export
 */

import { env } from './env';
import { AppConfig } from '../types/config';

/**
 * Application configuration
 */
export const config: AppConfig = {
  server: {
    port: env.PORT,
    nodeEnv: env.NODE_ENV,
    logLevel: env.LOG_LEVEL,
  },
  
  database: {
    uri: env.MONGODB_URI,
    poolSize: env.MONGODB_POOL_SIZE,
  },
  
  redis: {
    host: env.REDIS_HOST,
    port: env.REDIS_PORT,
    password: env.REDIS_PASSWORD || undefined,
    db: env.REDIS_DB,
  },
  
  security: {
    webhookSecret: env.WEBHOOK_SECRET_KEY,
    hmacSecret: env.HMAC_SECRET,
    webhookTimestampToleranceMs: env.WEBHOOK_TIMESTAMP_TOLERANCE_MS,
  },
  
  payment: {
    defaultFeePercent: env.DEFAULT_FEE_PERCENT,
    allowedCurrencies: env.ALLOWED_CURRENCIES,
  },
  
  rateLimit: {
    windowMs: env.RATE_LIMIT_WINDOW_MS,
    maxRequests: env.RATE_LIMIT_MAX_REQUESTS,
  },
};

/**
 * Check if running in development mode
 */
export const isDevelopment = env.NODE_ENV === 'development';

/**
 * Check if running in production mode
 */
export const isProduction = env.NODE_ENV === 'production';

/**
 * Check if running in test mode
 */
export const isTest = env.NODE_ENV === 'test';

/**
 * Feature flags
 */
export const features = {
  rateLimiting: env.ENABLE_RATE_LIMITING,
  compression: env.ENABLE_COMPRESSION,
  helmet: env.ENABLE_HELMET,
  logging: env.ENABLE_LOGGING,
};