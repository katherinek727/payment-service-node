import { Request, Response, NextFunction } from 'express';
import { body, param, validationResult } from 'express-validator';
import { Currency, isValidCurrency } from '../types';
import { ValidationError } from '../types';

/**
 * Validate request body
 */
export function validateRequest(validations: any[]) {
  return [
    ...validations,
    (req: Request, res: Response, next: NextFunction) => {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        throw new ValidationError('Validation failed', {
          errors: errors.array(),
        });
      }
      next();
    },
  ];
}

/**
 * Validate invoice creation request
 */
export const validateCreateInvoice = validateRequest([
  body('amount')
    .isFloat({ min: 0.01, max: 1000000 })
    .withMessage('Amount must be between 0.01 and 1,000,000')
    .custom((value) => {
      const decimalPart = value.toString().split('.')[1];
      if (decimalPart && decimalPart.length > 2) {
        throw new Error('Amount can have at most 2 decimal places');
      }
      return true;
    }),

  body('currency')
    .isString()
    .trim()
    .custom((value) => {
      if (!isValidCurrency(value)) {
        throw new Error(
          `Currency must be one of: ${Object.values(Currency).join(', ')}`
        );
      }
      return true;
    }),

  body('merchantId')
    .isString()
    .trim()
    .notEmpty()
    .withMessage('Merchant ID is required')
    .isLength({ min: 1, max: 100 })
    .withMessage('Merchant ID must be between 1 and 100 characters'),

  body('description')
    .optional()
    .isString()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Description cannot exceed 500 characters'),

  body('metadata')
    .optional()
    .isObject()
    .withMessage('Metadata must be an object'),
]);

/**
 * Validate webhook request
 */
export const validateWebhook = validateRequest([
  body('invoiceId')
    .isString()
    .trim()
    .notEmpty()
    .withMessage('Invoice ID is required'),

  body('status')
    .isString()
    .trim()
    .notEmpty()
    .withMessage('Status is required')
    .isIn(['paid', 'failed'])
    .withMessage('Status must be either "paid" or "failed"'),

  body('transactionId')
    .optional()
    .isString()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Transaction ID cannot exceed 100 characters'),

  body('paymentMethod')
    .optional()
    .isString()
    .trim()
    .isLength({ max: 50 })
    .withMessage('Payment method cannot exceed 50 characters'),

  body('timestamp')
    .isString()
    .trim()
    .notEmpty()
    .withMessage('Timestamp is required')
    .custom((value) => {
      const timestamp = parseInt(value, 10);
      if (isNaN(timestamp)) {
        throw new Error('Timestamp must be a valid number');
      }
      if (timestamp <= 0) {
        throw new Error('Timestamp must be positive');
      }
      return true;
    }),
]);

/**
 * Validate invoice ID parameter
 */
export const validateInvoiceId = validateRequest([
  param('id')
    .isString()
    .trim()
    .notEmpty()
    .withMessage('Invoice ID is required')
    .isLength({ min: 1, max: 100 })
    .withMessage('Invoice ID must be between 1 and 100 characters'),
]);

/**
 * Validate merchant ID parameter
 */
export const validateMerchantId = validateRequest([
  param('merchantId')
    .isString()
    .trim()
    .notEmpty()
    .withMessage('Merchant ID is required')
    .isLength({ min: 1, max: 100 })
    .withMessage('Merchant ID must be between 1 and 100 characters'),
]);

/**
 * Validate pagination parameters
 */
export const validatePagination = validateRequest([
  param('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100')
    .default(50),

  param('skip')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Skip must be a positive integer')
    .default(0),
]);

/**
 * Validate currency parameter
 */
export const validateCurrency = validateRequest([
  param('currency')
    .isString()
    .trim()
    .custom((value) => {
      if (!isValidCurrency(value)) {
        throw new Error(
          `Currency must be one of: ${Object.values(Currency).join(', ')}`
        );
      }
      return true;
    }),
]);

/**
 * Sanitize request body to prevent NoSQL injection
 */
export function sanitizeRequestBody(
  req: Request,
  res: Response,
  next: NextFunction
) {
  if (req.body) {
    // Remove any $ operators from object keys
    const sanitize = (obj: any): any => {
      if (Array.isArray(obj)) {
        return obj.map(sanitize);
      } else if (obj && typeof obj === 'object') {
        const sanitized: any = {};
        for (const [key, value] of Object.entries(obj)) {
          if (key.startsWith('$')) {
            continue; // Skip operators
          }
          sanitized[key] = sanitize(value);
        }
        return sanitized;
      }
      return obj;
    };

    req.body = sanitize(req.body);
  }

  next();
}