import { Currency } from './currency';

/**
 * Invoice status types
 */
export enum InvoiceStatus {
  PENDING = 'pending',
  PAID = 'paid',
  FAILED = 'failed',
  EXPIRED = 'expired',
}

/**
 * Invoice creation request DTO
 */
export interface CreateInvoiceRequest {
  amount: number;
  currency: Currency;
  merchantId: string;
  description?: string;
  metadata?: Record<string, any>;
}

/**
 * Invoice response DTO
 */
export interface InvoiceResponse {
  id: string;
  amount: number;
  currency: Currency;
  fee: number;
  amountToReceive: number;
  merchantId: string;
  status: InvoiceStatus;
  createdAt: Date;
  updatedAt: Date;
  feePercent: number;
  description?: string;
  metadata?: Record<string, any>;
}

/**
 * Webhook payload interface
 */
export interface WebhookPayload {
  invoiceId: string;
  status: 'paid' | 'failed';
  transactionId?: string;
  paymentMethod?: string;
  timestamp: string;
}

/**
 * Webhook headers interface
 */
export interface WebhookHeaders {
  signature: string;
  timestamp: string;
  nonce: string;
}

/**
 * Merchant settings interface
 */
export interface MerchantSettings {
  feePercent: number;
  webhookUrl?: string;
  allowedCurrencies: Currency[];
  isActive: boolean;
}