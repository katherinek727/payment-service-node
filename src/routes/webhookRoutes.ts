import { Router } from 'express';
import { WebhookController } from '../controllers/WebhookController';
import {
  validateWebhook,
  sanitizeRequestBody,
} from '../middleware/validation';

const router = Router();

/**
 * @route   POST /api/webhooks
 * @desc    Process payment webhook
 * @access  Public
 */
router.post(
  '/',
  sanitizeRequestBody,
  validateWebhook,
  WebhookController.processWebhook
);

/**
 * @route   POST /api/webhooks/test
 * @desc    Test webhook endpoint (development only)
 * @access  Public
 */
router.post(
  '/test',
  sanitizeRequestBody,
  WebhookController.testWebhook
);

/**
 * @route   POST /api/webhooks/validate
 * @desc    Validate webhook signature
 * @access  Public
 */
router.post(
  '/validate',
  sanitizeRequestBody,
  WebhookController.validateSignature
);

/**
 * @route   GET /api/webhooks/statistics
 * @desc    Get webhook statistics
 * @access  Private
 */
router.get(
  '/statistics',
  WebhookController.getStatistics
);

/**
 * @route   GET /api/webhooks/health
 * @desc    Webhook service health check
 * @access  Public
 */
router.get(
  '/health',
  WebhookController.healthCheck
);

/**
 * @route   POST /api/webhooks/cleanup
 * @desc    Cleanup old webhook data
 * @access  Private
 */
router.post(
  '/cleanup',
  WebhookController.cleanup
);

export default router;