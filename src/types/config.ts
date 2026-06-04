/**
 * Application configuration interface
 */
export interface AppConfig {
  server: {
    port: number;
    nodeEnv: string;
    logLevel: string;
  };
  
  database: {
    uri: string;
    poolSize: number;
  };
  
  redis: {
    host: string;
    port: number;
    password?: string;
    db: number;
  };
  
  security: {
    webhookSecret: string;
    hmacSecret: string;
    webhookTimestampToleranceMs: number;
  };
  
  payment: {
    defaultFeePercent: number;
    allowedCurrencies: string[];
  };
  
  rateLimit: {
    windowMs: number;
    maxRequests: number;
  };
}