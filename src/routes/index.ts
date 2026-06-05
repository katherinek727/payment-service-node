import { Router } from 'express';
import invoiceRoutes from './invoiceRoutes';
import webhookRoutes from './webhookRoutes';
import healthRoutes from './healthRoutes';

const router = Router();

/**
 * API Routes
 */
router.use('/invoices', invoiceRoutes);
router.use('/webhooks', webhookRoutes);
router.use('/health', healthRoutes);

/**
 * Root endpoint
 */
router.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Payment Service API',
    version: '1.0.0',
    endpoints: {
      invoices: '/api/invoices',
      webhooks: '/api/webhooks',
      health: '/api/health',
    },
    documentation: 'See API documentation for details',
  });
});

export default router;