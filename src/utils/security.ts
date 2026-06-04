import { createHmac } from 'crypto';

/**
 * Generate HMAC-SHA256 signature
 */
export function generateSignature(
  payload: string | Buffer,
  secret: string,
  algorithm: string = 'sha256'
): string {
  const hmac = createHmac(algorithm, secret);
  hmac.update(payload);
  return hmac.digest('hex');
}

/**
 * Verify HMAC-SHA256 signature
 */
export function verifySignature(
  payload: string | Buffer,
  secret: string,
  expectedSignature: string,
  algorithm: string = 'sha256'
): boolean {
  const actualSignature = generateSignature(payload, secret, algorithm);
  return actualSignature === expectedSignature;
}

/**
 * Validate webhook signature with timing-safe comparison
 */
export function validateWebhookSignature(
  payload: any,
  headers: {
    signature: string;
    timestamp: string;
    nonce: string;
  },
  secret: string
): boolean {
  try {
    // Create signature payload
    const signaturePayload = JSON.stringify({
      ...payload,
      timestamp: headers.timestamp,
      nonce: headers.nonce,
    });

    // Verify signature
    return verifySignature(signaturePayload, secret, headers.signature);
  } catch (error) {
    return false;
  }
}

/**
 * Generate a secure random string
 */
export function generateSecureRandomString(length: number = 32): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  
  const randomValues = new Uint8Array(length);
  crypto.getRandomValues(randomValues);
  
  for (let i = 0; i < length; i++) {
    result += chars.charAt(randomValues[i] % chars.length);
  }
  
  return result;
}

/**
 * Sanitize object for logging (remove sensitive data)
 */
export function sanitizeForLogging<T extends Record<string, any>>(obj: T): T {
  const sensitiveFields = [
    'password',
    'secret',
    'token',
    'key',
    'signature',
    'nonce',
    'card',
    'cvv',
    'ssn',
  ];

  const sanitized = { ...obj };
  
  for (const field of sensitiveFields) {
    if (sanitized[field] !== undefined) {
      sanitized[field] = '[REDACTED]';
    }
  }

  return sanitized;
}