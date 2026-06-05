import { WebhookNonce } from '../models/WebhookNonce';
import { InvoiceService } from './InvoiceService';
import { redisConnection } from '../database/redis';
import { config } from '../config';
import {
  WebhookPayload,
  ValidationError,
  ConflictError,
  InternalError,
  InvoiceStatus,
} from '../types';
import { log } from '../utils/logger';
import {
  validateTimestamp,
  generateSignature,
  verifySignature,
} from '../utils/security';

/**
 * Webhook service for processing payment notifications
 */
export class WebhookService {
  private static readonly NONCE_REDIS_KEY_PREFIX = 'webhook_nonce:';
  private static readonly PROCESSING_LOCK_PREFIX = 'webhook_processing:';

  /**
   * Validate webhook headers and nonce
   */
  static async validateWebhook(
    headers: {
      signature: string;
      timestamp: string;
      nonce: string;
    },
    payload: WebhookPayload
  ): Promise<void> {
    log.debug('Validating webhook', { headers, payload });

    try {
      // Validate signature
      const isSignatureValid = this.validateSignature(headers, payload);
      if (!isSignatureValid) {
        throw new ValidationError('Invalid webhook signature');
      }

      // Validate timestamp
      const timestampMs = parseInt(headers.timestamp, 10);
      if (isNaN(timestampMs)) {
        throw new ValidationError('Invalid timestamp format');
      }

      if (!validateTimestamp(timestampMs, config.security.webhookTimestampToleranceMs)) {
        throw new ValidationError('Webhook timestamp is outside acceptable range');
      }

      // Validate nonce (check for replay attacks)
      const isNonceValid = await this.validateNonce(headers.nonce, payload.invoiceId);
      if (!isNonceValid) {
        throw new ConflictError('Duplicate webhook nonce detected');
      }

      log.debug('Webhook validation successful', { invoiceId: payload.invoiceId });

    } catch (error) {
      log.error('Webhook validation failed', error as Error, { headers, payload });
      throw error;
    }
  }

  /**
   * Validate webhook signature
   */
  static validateSignature(
    headers: { signature: string; timestamp: string; nonce: string },
    payload: WebhookPayload
  ): boolean {
    // Create the exact string that was signed
    const signatureData = JSON.stringify({
      ...payload,
      timestamp: headers.timestamp,
      nonce: headers.nonce,
    });

    return verifySignature(
      signatureData,
      config.security.webhookSecret,
      headers.signature
    );
  }

  /**
   * Validate nonce to prevent replay attacks
   */
  static async validateNonce(nonce: string, invoiceId: string): Promise<boolean> {
    // Try Redis first for performance
    const redisKey = `${this.NONCE_REDIS_KEY_PREFIX}${nonce}`;
    
    try {
      // Check if nonce exists in Redis
      const existsInRedis = await redisConnection.exists(redisKey);
      if (existsInRedis) {
        return false; // Nonce already used
      }

      // Set nonce in Redis with short TTL (1 hour)
      const wasSet = await redisConnection.setnx(redisKey, invoiceId, 3600);
      if (!wasSet) {
        return false; // Someone else set it concurrently
      }

      // Also store in MongoDB for persistence
      try {
        const webhookNonce = new WebhookNonce({
          nonce,
          invoiceId,
          timestamp: Date.now(),
          processed: false,
        });

        await webhookNonce.save();
      } catch (mongoError) {
        // If MongoDB fails, we still have Redis protection
        log.warn('Failed to save nonce to MongoDB, but Redis protection is active', {
          nonce,
          invoiceId,
          error: mongoError,
        });
      }

      return true;

    } catch (error) {
      log.error('Error validating nonce', error as Error, { nonce, invoiceId });
      // In case of Redis failure, we should fail closed for security
      return false;
    }
  }

  /**
   * Process webhook and update invoice status
   */
  static async processWebhook(payload: WebhookPayload): Promise<void> {
    const { invoiceId, status } = payload;
    
    log.info('Processing webhook', { invoiceId, status });

    // Acquire distributed lock to prevent concurrent processing
    const lockKey = `${this.PROCESSING_LOCK_PREFIX}${invoiceId}`;
    const lockAcquired = await this.acquireLock(lockKey);

    if (!lockAcquired) {
      log.warn('Invoice is already being processed', { invoiceId });
      throw new ConflictError('Invoice is already being processed');
    }

    try {
      // Convert status to InvoiceStatus enum
      const invoiceStatus = status === 'paid' ? InvoiceStatus.PAID : InvoiceStatus.FAILED;

      // Process invoice status update
      await InvoiceService.processStatusUpdate(
        invoiceId,
        invoiceStatus,
        payload.transactionId,
        payload.paymentMethod
      );

      // Mark nonce as processed in MongoDB
      await this.markNonceAsProcessed(payload);

      log.info('Webhook processed successfully', { invoiceId, status });

    } finally {
      // Release lock
      await this.releaseLock(lockKey);
    }
  }

  /**
   * Acquire distributed lock for invoice processing
   */
  private static async acquireLock(lockKey: string): Promise<boolean> {
    try {
      // Try to acquire lock with 10 second TTL
      const acquired = await redisConnection.setnx(lockKey, '1', 10);
      return acquired;
    } catch (error) {
      log.error('Error acquiring lock', error as Error, { lockKey });
      return false;
    }
  }

  /**
   * Release distributed lock
   */
  private static async releaseLock(lockKey: string): Promise<void> {
    try {
      await redisConnection.del(lockKey);
    } catch (error) {
      log.error('Error releasing lock', error as Error, { lockKey });
    }
  }

  /**
   * Mark nonce as processed
   */
  private static async markNonceAsProcessed(payload: WebhookPayload): Promise<void> {
    try {
      await WebhookNonce.updateOne(
        { nonce: payload.timestamp }, // Using timestamp as nonce in this implementation
        { $set: { processed: true } }
      );
    } catch (error) {
      log.error('Error marking nonce as processed', error as Error, { payload });
    }
  }

  /**
   * Generate webhook signature for testing
   */
  static generateTestSignature(
    payload: WebhookPayload,
    timestamp: string,
    nonce: string
  ): string {
    const signatureData = JSON.stringify({
      ...payload,
      timestamp,
      nonce,
    });

    return generateSignature(signatureData, config.security.webhookSecret);
  }

  /**
   * Cleanup old nonces
   */
  static async cleanupOldNonces(): Promise<number> {
    log.debug('Cleaning up old nonces');

    try {
      const oneHourAgo = new Date(Date.now() - 3600000);
      
      const result = await WebhookNonce.deleteMany({
        createdAt: { $lt: oneHourAgo },
      });

      const deletedCount = result.deletedCount;

      if (deletedCount > 0) {
        log.info(`${deletedCount} old nonces cleaned up`);
      }

      return deletedCount;

    } catch (error) {
      log.error('Error cleaning up old nonces', error as Error);
      throw error;
    }
  }

  /**
   * Get webhook processing statistics
   */
  static async getStatistics(): Promise<{
    totalProcessed: number;
    successful: number;
    failed: number;
    duplicateNonces: number;
    recentErrors: Array<{ error: string; count: number }>;
  }> {
    log.debug('Getting webhook statistics');

    try {
      const lastHour = new Date(Date.now() - 3600000);

      // In a real implementation, we would query statistics from a monitoring system
      // For now, return mock statistics
      return {
        totalProcessed: 0,
        successful: 0,
        failed: 0,
        duplicateNonces: 0,
        recentErrors: [],
      };

    } catch (error) {
      log.error('Error getting webhook statistics', error as Error);
      throw error;
    }
  }
}