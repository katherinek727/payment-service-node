import { CreateInvoiceRequest, Currency, isValidCurrency } from '../types';

/**
 * Validate invoice creation request
 */
export function validateCreateInvoiceRequest(data: any): CreateInvoiceRequest {
  const errors: string[] = [];

  // Validate amount
  if (typeof data.amount !== 'number' || data.amount <= 0) {
    errors.push('Amount must be a positive number');
  }

  // Validate currency
  if (!data.currency || !isValidCurrency(data.currency)) {
    errors.push(`Currency must be one of: ${Object.values(Currency).join(', ')}`);
  }

  // Validate merchantId
  if (!data.merchantId || typeof data.merchantId !== 'string' || data.merchantId.trim() === '') {
    errors.push('Merchant ID is required');
  }

  if (errors.length > 0) {
    throw new Error(`Validation failed: ${errors.join(', ')}`);
  }

  return {
    amount: data.amount,
    currency: data.currency as Currency,
    merchantId: data.merchantId.trim(),
    description: data.description,
    metadata: data.metadata,
  };
}

/**
 * Validate amount with precision
 */
export function validateAmount(amount: number, decimalPlaces: number = 2): boolean {
  if (typeof amount !== 'number' || !isFinite(amount) || amount <= 0) {
    return false;
  }

  // Check decimal places
  const decimalPart = amount.toString().split('.')[1];
  if (decimalPart && decimalPart.length > decimalPlaces) {
    return false;
  }

  return true;
}

/**
 * Validate currency code
 */
export function validateCurrency(currency: string): currency is Currency {
  return isValidCurrency(currency);
}

/**
 * Validate timestamp is within tolerance
 */
export function validateTimestamp(
  timestamp: string | number,
  toleranceMs: number = 300000
): boolean {
  const timestampMs = typeof timestamp === 'string' 
    ? parseInt(timestamp, 10) 
    : timestamp;
  
  const now = Date.now();
  const diff = Math.abs(now - timestampMs);
  
  return diff <= toleranceMs;
}

/**
 * Generate a unique nonce
 */
export function generateNonce(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}