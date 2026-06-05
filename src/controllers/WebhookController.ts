import { Request, Response } from 'express';
import { WebhookService } from '../services/WebhookService';
import { WebhookPayload } from '../types';
import { log } from '../utils/logger';
import { asyncHandler } from '../middleware/errorHandler';

/**
 * Webhook controller
 */
export class WebhookController {
  /**
   * Process webhook from payment system
   */
  static processWebhook = asyncHandler(async (req: Request, res: Response) => {
    // Extract headers
    const signature = req.get('X-Signature');
    const timestamp = req.get('X-Timestamp');
    const nonce = req.get('X-Nonce');

    log.info('Received webhook', {
      signature,
      timestamp,
      nonce,
      body: req.body,
    });

    // Validate headers
    if (!signature || !timestamp || !nonce) {
      return res.status(400).json({
        success: false,
        error: {
          message: 'Missing required headers: X-Signature, X-Timestamp, X-Nonce',
        },
      });
    }

    const payload: WebhookPayload = {
      invoiceId: req.body.invoiceId,
      status: req.body.status,
      transactionId: req.body.transactionId,
      paymentMethod: req.body.paymentMethod,
      timestamp: timestamp,
    };

    // Validate webhook
    await WebhookService.validateWebhook(
      { signature, timestamp, nonce },
      payload
    );

    // Process webhook asynchronously
    WebhookService.processWebhook(payload)
      .then(() => {
        log.info('Webhook processed successfully', { invoiceId: payload.invoiceId });
      })
      .catch((error) => {
        log.error('Failed to process webhook', error, { invoiceId: payload.invoiceId });
      });

    // Return 200 immediately to acknowledge receipt
    res.status(200).json({
      success: true,
      message: 'Webhook received and being processed',
      data: {
        invoiceId: payload.invoiceId,
        status: payload.status,
        acceptedAt: new Date().toISOString(),
      },
    });
  });

  /**
   * Test webhook endpoint (for development only)
   */
  static testWebhook = asyncHandler(async (req: Request, res: Response) => {
    const { invoiceId, status, transactionId, paymentMethod } = req.body;

    log.info('Processing test webhook', {
      invoiceId,
      status,
      transactionId,
      paymentMethod,
    });

    // Generate test headers
    const timestamp = Date.now().toString();
    const nonce = `${timestamp}-${Math.random().toString(36).substr(2, 9)}`;

    const payload: WebhookPayload = {
      invoiceId,
      status,
      transactionId,
      paymentMethod,
      timestamp,
    };

    // Generate signature
    const signature = WebhookService.generateTestSignature(payload, timestamp, nonce);

    // Set headers
    const headers = {
      'X-Signature': signature,
      'X-Timestamp': timestamp,
      'X-Nonce': nonce,
    };

    // Validate webhook (should pass since we just generated it)
    await WebhookService.validateWebhook(
      { signature, timestamp, nonce },
      payload
    );

    // Process webhook
    await WebhookService.processWebhook(payload);

    res.status(200).json({
      success: true,
      message: 'Test webhook processed successfully',
      data: {
        invoiceId,
        status,
        headers,
        processedAt: new Date().toISOString(),
      },
    });
  });

  /**
   * Get webhook statistics
   */
  static getStatistics = asyncHandler(async (req: Request, res: Response) => {
    log.debug('Getting webhook statistics');

    const statistics = await WebhookService.getStatistics();

    res.status(200).json({
      success: true,
      data: statistics,
    });
  });

  /**
   * Cleanup old webhook data
   */
  static cleanup = asyncHandler(async (req: Request, res: Response) => {
    log.info('Cleaning up old webhook data');

    const noncesCleaned = await WebhookService.cleanupOldNonces();

    res.status(200).json({
      success: true,
      data: {
        noncesCleaned,
        message: `${noncesCleaned} old nonces cleaned up`,
      },
    });
  });

  /**
   * Validate webhook signature (for testing)
   */
  static validateSignature = asyncHandler(async (req: Request, res: Response) => {
    const { payload, signature, timestamp, nonce } = req.body;

    log.debug('Validating webhook signature', {
      payload,
      signature,
      timestamp,
      nonce,
    });

    const isValid = WebhookService.validateSignature(
      { signature, timestamp, nonce },
      payload
    );

    res.status(200).json({
      success: true,
      data: {
        isValid,
        message: isValid ? 'Signature is valid' : 'Signature is invalid',
      },
    });
  });

  /**
   * Health check for webhook processing
   */
  static healthCheck = asyncHandler(async (req: Request, res: Response) => {
    log.debug('Webhook health check');

    // Check if webhook service is functioning
    const testPayload: WebhookPayload = {
      invoiceId: 'test-' + Date.now(),
      status: 'paid',
      timestamp: Date.now().toString(),
    };

    const timestamp = Date.now().toString();
    const nonce = `${timestamp}-${Math.random().toString(36).substr(2, 9)}`;
    const signature = WebhookService.generateTestSignature(
      testPayload,
      timestamp,
      nonce
    );

    const isValid = WebhookService.validateSignature(
      { signature, timestamp, nonce },
      testPayload
    );

    res.status(200).json({
      success: true,
      data: {
        status: 'healthy',
        signatureValidation: isValid,
        timestamp: new Date().toISOString(),
      },
    });
  });
}