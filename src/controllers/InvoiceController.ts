import { Request, Response } from 'express';
import { InvoiceService } from '../services/InvoiceService';
import { CreateInvoiceRequest, InvoiceStatus } from '../types';
import { log } from '../utils/logger';
import { asyncHandler } from '../middleware/errorHandler';

/**
 * Invoice controller
 */
export class InvoiceController {
  /**
   * Create a new invoice
   */
  static createInvoice = asyncHandler(async (req: Request, res: Response) => {
    const requestData: CreateInvoiceRequest = {
      amount: req.body.amount,
      currency: req.body.currency,
      merchantId: req.body.merchantId,
      description: req.body.description,
      metadata: req.body.metadata,
    };

    log.info('Creating invoice', { data: requestData });

    const invoice = await InvoiceService.createInvoice(requestData);

    res.status(201).json({
      success: true,
      data: invoice,
    });
  });

  /**
   * Get invoice by ID
   */
  static getInvoice = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const { merchantId } = req.query;

    log.debug('Getting invoice', { id, merchantId });

    const invoice = await InvoiceService.getInvoiceById(
      id,
      merchantId as string | undefined
    );

    res.status(200).json({
      success: true,
      data: invoice,
    });
  });

  /**
   * Get invoice by invoice number
   */
  static getInvoiceByNumber = asyncHandler(async (req: Request, res: Response) => {
    const { invoiceNumber, merchantId } = req.params;

    log.debug('Getting invoice by number', { invoiceNumber, merchantId });

    const invoice = await InvoiceService.getInvoiceByNumber(
      invoiceNumber,
      merchantId
    );

    res.status(200).json({
      success: true,
      data: invoice,
    });
  });

  /**
   * Get merchant invoices
   */
  static getMerchantInvoices = asyncHandler(async (req: Request, res: Response) => {
    const { merchantId } = req.params;
    const { status, limit = '50', skip = '0' } = req.query;

    log.debug('Getting merchant invoices', {
      merchantId,
      status,
      limit,
      skip,
    });

    const invoices = await InvoiceService.getMerchantInvoices(
      merchantId,
      status as InvoiceStatus | undefined,
      parseInt(limit as string, 10),
      parseInt(skip as string, 10)
    );

    res.status(200).json({
      success: true,
      data: invoices,
      pagination: {
        total: invoices.length,
        limit: parseInt(limit as string, 10),
        skip: parseInt(skip as string, 10),
        hasMore: invoices.length === parseInt(limit as string, 10),
      },
    });
  });

  /**
   * Get invoice summary
   */
  static getInvoiceSummary = asyncHandler(async (req: Request, res: Response) => {
    const { merchantId } = req.params;

    log.debug('Getting invoice summary', { merchantId });

    const summary = await InvoiceService.calculateSummary(merchantId);

    res.status(200).json({
      success: true,
      data: summary,
    });
  });

  /**
   * Update invoice status (admin only)
   */
  static updateInvoiceStatus = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const { status, transactionId, paymentMethod } = req.body;

    log.info('Updating invoice status', {
      id,
      status,
      transactionId,
      paymentMethod,
    });

    if (!status || !['paid', 'failed', 'pending', 'expired'].includes(status)) {
      return res.status(400).json({
        success: false,
        error: {
          message: 'Status must be one of: paid, failed, pending, expired',
        },
      });
    }

    const invoice = await InvoiceService.processStatusUpdate(
      id,
      status as InvoiceStatus,
      transactionId,
      paymentMethod
    );

    res.status(200).json({
      success: true,
      data: invoice,
    });
  });

  /**
   * Expire pending invoices (admin only)
   */
  static expirePendingInvoices = asyncHandler(async (req: Request, res: Response) => {
    log.info('Expiring pending invoices');

    const expiredCount = await InvoiceService.expirePendingInvoices();

    res.status(200).json({
      success: true,
      data: {
        expiredCount,
        message: `${expiredCount} invoices expired`,
      },
    });
  });

  /**
   * Get invoice statistics
   */
  static getStatistics = asyncHandler(async (req: Request, res: Response) => {
    const { merchantId } = req.params;

    log.debug('Getting invoice statistics', { merchantId });

    // In a real implementation, we would have more comprehensive statistics
    const summary = await InvoiceService.calculateSummary(merchantId);
    const invoices = await InvoiceService.getMerchantInvoices(merchantId);

    const statusCounts = invoices.reduce(
      (counts, invoice) => {
        counts[invoice.status] = (counts[invoice.status] || 0) + 1;
        return counts;
      },
      {} as Record<string, number>
    );

    res.status(200).json({
      success: true,
      data: {
        summary,
        statusCounts,
        totalInvoices: invoices.length,
        recentInvoices: invoices.slice(0, 10),
      },
    });
  });
}