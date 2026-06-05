import { Router } from 'express';
import { InvoiceController } from '../controllers/InvoiceController';
import {
  validateCreateInvoice,
  validateInvoiceId,
  validateMerchantId,
  sanitizeRequestBody,
} from '../middleware/validation';

const router = Router();

/**
 * @route   POST /api/invoices
 * @desc    Create a new invoice
 * @access  Public
 */
router.post(
  '/',
  sanitizeRequestBody,
  validateCreateInvoice,
  InvoiceController.createInvoice
);

/**
 * @route   GET /api/invoices/:id
 * @desc    Get invoice by ID
 * @access  Public
 */
router.get(
  '/:id',
  validateInvoiceId,
  InvoiceController.getInvoice
);

/**
 * @route   GET /api/invoices/merchant/:merchantId
 * @desc    Get merchant invoices
 * @access  Public
 */
router.get(
  '/merchant/:merchantId',
  validateMerchantId,
  InvoiceController.getMerchantInvoices
);

/**
 * @route   GET /api/invoices/number/:invoiceNumber/merchant/:merchantId
 * @desc    Get invoice by invoice number and merchant ID
 * @access  Public
 */
router.get(
  '/number/:invoiceNumber/merchant/:merchantId',
  InvoiceController.getInvoiceByNumber
);

/**
 * @route   GET /api/invoices/summary/:merchantId
 * @desc    Get invoice summary for merchant
 * @access  Public
 */
router.get(
  '/summary/:merchantId',
  validateMerchantId,
  InvoiceController.getInvoiceSummary
);

/**
 * @route   GET /api/invoices/statistics/:merchantId
 * @desc    Get invoice statistics for merchant
 * @access  Public
 */
router.get(
  '/statistics/:merchantId',
  validateMerchantId,
  InvoiceController.getStatistics
);

/**
 * @route   PUT /api/invoices/:id/status
 * @desc    Update invoice status (admin)
 * @access  Private
 */
router.put(
  '/:id/status',
  validateInvoiceId,
  InvoiceController.updateInvoiceStatus
);

/**
 * @route   POST /api/invoices/expire-pending
 * @desc    Expire pending invoices (admin)
 * @access  Private
 */
router.post(
  '/expire-pending',
  InvoiceController.expirePendingInvoices
);

export default router;