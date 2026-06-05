import dotenv from 'dotenv';
import path from 'path';

/**
 * Load environment variables from .env file
 */
dotenv.config({
  path: path.resolve(process.cwd(), '.env'),
});

/**
 * Validate required environment variables
 */
function validateEnv() {
  const requiredEnvVars = [
    'WEBHOOK_SECRET_KEY',
    'HMAC_SECRET',
  ];

  const missingEnvVars = requiredEnvVars.filter(
    (envVar) => !process.env[envVar] || process.env[envVar] === ''
  );

  if (missingEnvVars.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missingEnvVars.join(', ')}`
    );
  }
}

/**
 * Get environment variable with fallback
 */
function getEnv(key: string, defaultValue?: string): string {
  const value = process.env[key];
  
  if (value === undefined || value === '') {
    if (defaultValue !== undefined) {
      return defaultValue;
    }
    throw new Error(`Environment variable ${key} is required`);
  }
  
  return value;
}

/**
 * Get environment variable as number
 */
function getEnvNumber(key: string, defaultValue?: number): number {
  const value = getEnv(key, defaultValue?.toString());
  const numValue = Number(value);
  
  if (isNaN(numValue)) {
    throw new Error(`Environment variable ${key} must be a number`);
  }
  
  return numValue;
}

/**
 * Get environment variable as boolean
 */
function getEnvBoolean(key: string, defaultValue?: boolean): boolean {
  const value = getEnv(key, defaultValue?.toString());
  return value.toLowerCase() === 'true';
}

/**
 * Parse comma-separated list
 */
function getEnvList(key: string, defaultValue: string[] = []): string[] {
  const value = getEnv(key, defaultValue.join(','));
  return value.split(',').map((item) => item.trim()).filter(Boolean);
}

/**
 * Environment configuration
 */
export const env = {
  // Server
  NODE_ENV: getEnv('NODE_ENV', 'development'),
  PORT: getEnvNumber('PORT', 3000),
  LOG_LEVEL: getEnv('LOG_LEVEL', 'info'),

  // MongoDB
  MONGODB_URI: getEnv('MONGODB_URI', 'mongodb://localhost:27017/payment_service'),
  MONGODB_POOL_SIZE: getEnvNumber('MONGODB_POOL_SIZE', 10),

  // Redis
  REDIS_HOST: getEnv('REDIS_HOST', 'localhost'),
  REDIS_PORT: getEnvNumber('REDIS_PORT', 6379),
  REDIS_PASSWORD: getEnv('REDIS_PASSWORD', ''),
  REDIS_DB: getEnvNumber('REDIS_DB', 0),

  // Security
  WEBHOOK_SECRET_KEY: getEnv('WEBHOOK_SECRET_KEY'),
  HMAC_SECRET: getEnv('HMAC_SECRET'),
  WEBHOOK_TIMESTAMP_TOLERANCE_MS: getEnvNumber('WEBHOOK_TIMESTAMP_TOLERANCE_MS', 300000),

  // Payment
  DEFAULT_FEE_PERCENT: getEnvNumber('DEFAULT_FEE_PERCENT', 2.9),
  ALLOWED_CURRENCIES: getEnvList('ALLOWED_CURRENCIES', ['USD', 'EUR', 'GBP', 'RUB']),

  // Rate Limiting
  RATE_LIMIT_WINDOW_MS: getEnvNumber('RATE_LIMIT_WINDOW_MS', 900000),
  RATE_LIMIT_MAX_REQUESTS: getEnvNumber('RATE_LIMIT_MAX_REQUESTS', 100),

  // Feature flags
  ENABLE_RATE_LIMITING: getEnvBoolean('ENABLE_RATE_LIMITING', true),
  ENABLE_COMPRESSION: getEnvBoolean('ENABLE_COMPRESSION', true),
  ENABLE_HELMET: getEnvBoolean('ENABLE_HELMET', true),
  ENABLE_LOGGING: getEnvBoolean('ENABLE_LOGGING', true),
};

/**
 * Validate environment on startup
 */
try {
  validateEnv();
  console.log('✅ Environment configuration validated successfully');
} catch (error) {
  console.error('❌ Environment validation failed:', error.message);
  process.exit(1);
}