/**
 * Base error class for application errors
 */
export class AppError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly statusCode: number = 500,
    public readonly details?: Record<string, any>
  ) {
    super(message);
    this.name = 'AppError';
  }
}

/**
 * Validation error
 */
export class ValidationError extends AppError {
  constructor(message: string, details?: Record<string, any>) {
    super('VALIDATION_ERROR', message, 400, details);
  }
}

/**
 * Authentication/Authorization error
 */
export class AuthError extends AppError {
  constructor(message: string, details?: Record<string, any>) {
    super('AUTH_ERROR', message, 401, details);
  }
}

/**
 * Not found error
 */
export class NotFoundError extends AppError {
  constructor(message: string, details?: Record<string, any>) {
    super('NOT_FOUND', message, 404, details);
  }
}

/**
 * Conflict error (e.g., duplicate, already processed)
 */
export class ConflictError extends AppError {
  constructor(message: string, details?: Record<string, any>) {
    super('CONFLICT', message, 409, details);
  }
}

/**
 * Internal server error
 */
export class InternalError extends AppError {
  constructor(message: string, details?: Record<string, any>) {
    super('INTERNAL_ERROR', message, 500, details);
  }
}

/**
 * Error codes enumeration
 */
export enum ErrorCode {
  // Validation errors
  INVALID_AMOUNT = 'INVALID_AMOUNT',
  INVALID_CURRENCY = 'INVALID_CURRENCY',
  INVALID_MERCHANT = 'INVALID_MERCHANT',
  INVALID_SIGNATURE = 'INVALID_SIGNATURE',
  INVALID_TIMESTAMP = 'INVALID_TIMESTAMP',
  DUPLICATE_NONCE = 'DUPLICATE_NONCE',
  
  // Business logic errors
  INVOICE_NOT_FOUND = 'INVOICE_NOT_FOUND',
  INVOICE_ALREADY_PAID = 'INVOICE_ALREADY_PAID',
  INVOICE_ALREADY_FAILED = 'INVOICE_ALREADY_FAILED',
  MERCHANT_NOT_ACTIVE = 'MERCHANT_NOT_ACTIVE',
  
  // System errors
  DATABASE_ERROR = 'DATABASE_ERROR',
  REDIS_ERROR = 'REDIS_ERROR',
  WEBHOOK_PROCESSING_ERROR = 'WEBHOOK_PROCESSING_ERROR',
}