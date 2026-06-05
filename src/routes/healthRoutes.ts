import { Router } from 'express';
import { HealthController } from '../controllers/HealthController';

const router = Router();

/**
 * @route   GET /api/health
 * @desc    Comprehensive health check
 * @access  Public
 */
router.get(
  '/',
  HealthController.healthCheck
);

/**
 * @route   GET /api/health/liveness
 * @desc    Liveness probe
 * @access  Public
 */
router.get(
  '/liveness',
  HealthController.liveness
);

/**
 * @route   GET /api/health/readiness
 * @desc    Readiness probe
 * @access  Public
 */
router.get(
  '/readiness',
  HealthController.readiness
);

/**
 * @route   GET /api/health/ping
 * @desc    Simple ping endpoint
 * @access  Public
 */
router.get(
  '/ping',
  HealthController.ping
);

/**
 * @route   GET /api/health/system
 * @desc    System information
 * @access  Private
 */
router.get(
  '/system',
  HealthController.systemInfo
);

/**
 * @route   GET /api/health/metrics
 * @desc    Application metrics
 * @access  Private
 */
router.get(
  '/metrics',
  HealthController.metrics
);

export default router;