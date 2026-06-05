import { Types } from 'mongoose';
import { Invoice, IInvoice } from '../models/Invoice';
import { InvoiceFactory } from '../models/factories/InvoiceFactory';
import { InvoiceRepository } from '../models/repositories/InvoiceRepository';
import { MerchantService } from './MerchantService';
import {
  CreateInvoiceRequest,
  InvoiceResponse,
  InvoiceStatus,
  ValidationError,
  NotFoundError,
  ConflictError,
} from '../types';
import { log } from '../utils/logger';
import { validateAmount, validateCurrency } from '../utils/validation';

/**
 * Invoice service for business logic
 */
export class InvoiceService {
  /**
   * Create a new invoice
   */
  static async createInvoice(data: CreateInvoiceRequest): Promise<InvoiceResponse> {
    log.info('Creating invoice', { data });

    try {
      // Validate input data
      if (!validateAmount(data.amount)) {
        throw new ValidationError(
          'Amount must be a positive number with up to 2 decimal places',
          { amount: data.amount }
        );
      }

      if (!validateCurrency(data.currency)) {
        throw new ValidationError(
          `Invalid currency: ${data.currency}`,
          { currency: data.currency }
        );
      }

      // Validate merchant
      const merchant = await MerchantService.validateMerchant(
        data.merchantId,
        data.currency
      );

      // Calculate fee and create invoice
      const feePercent = merchant.feePercent;
      const invoice = InvoiceFactory.createInvoice(
        data,
        merchant._id as Types.ObjectId,
        feePercent
      );

      // Save invoice
      const savedInvoice = await InvoiceRepository.create(invoice);

      log.info('Invoice created successfully', {
        invoiceId: savedInvoice._id,
        invoiceNumber: savedInvoice.invoiceNumber,
        merchantId: data.merchantId,
      });

      // Create response
      return InvoiceFactory.createInvoiceResponse(savedInvoice);

    } catch (error) {
      if (error instanceof ValidationError || error instanceof NotFoundError) {
        throw error;
      }

      log.error('Error creating invoice', error as Error, { data });
      throw new ValidationError('Failed to create invoice', { originalError: error.message });
    }
  }

  /**
   * Get invoice by ID
   */
  static async getInvoiceById(
    invoiceId: string,
    merchantId?: string
  ): Promise<InvoiceResponse> {
    log.debug('Getting invoice', { invoiceId, merchantId });

    try {
      let invoice: IInvoice | null;

      if (merchantId) {
        // Get invoice with merchant validation
        if (!Types.ObjectId.isValid(invoiceId) || !Types.ObjectId.isValid(merchantId)) {
          throw new ValidationError('Invalid invoice or merchant ID');
        }

        invoice = await InvoiceRepository.findByInvoiceNumberAndMerchant(
          invoiceId,
          merchantId
        );

        if (!invoice) {
          invoice = await Invoice.findById(invoiceId)
            .where('merchantId')
            .equals(merchantId)
            .exec();
        }
      } else {
        // Get invoice without merchant validation (admin use)
        invoice = await InvoiceRepository.findById(invoiceId);
      }

      if (!invoice) {
        throw new NotFoundError(`Invoice ${invoiceId} not found`);
      }

      return InvoiceFactory.createInvoiceResponse(invoice);

    } catch (error) {
      if (error instanceof NotFoundError) {
        throw error;
      }

      log.error('Error getting invoice', error as Error, { invoiceId, merchantId });
      throw error;
    }
  }

  /**
   * Get invoice by invoice number
   */
  static async getInvoiceByNumber(
    invoiceNumber: string,
    merchantId: string
  ): Promise<InvoiceResponse> {
    log.debug('Getting invoice by number', { invoiceNumber, merchantId });

    try {
      const invoice = await InvoiceRepository.findByInvoiceNumberAndMerchant(
        invoiceNumber,
        merchantId
      );

      if (!invoice) {
        throw new NotFoundError(`Invoice ${invoiceNumber} not found`);
      }

      return InvoiceFactory.createInvoiceResponse(invoice);

    } catch (error) {
      if (error instanceof NotFoundError) {
        throw error;
      }

      log.error('Error getting invoice by number', error as Error, {
        invoiceNumber,
        merchantId,
      });
      throw error;
    }
  }

  /**
   * Process invoice status update
   */
  static async processStatusUpdate(
    invoiceId: string,
    status: InvoiceStatus,
    transactionId?: string,
    paymentMethod?: string
  ): Promise<InvoiceResponse> {
    log.info('Processing invoice status update', {
      invoiceId,
      status,
      transactionId,
      paymentMethod,
    });

    try {
      // Check if invoice can be updated
      const canUpdate = await InvoiceRepository.canUpdateStatus(invoiceId);
      if (!canUpdate) {
        const invoice = await InvoiceRepository.findById(invoiceId);
        if (!invoice) {
          throw new NotFoundError(`Invoice ${invoiceId} not found`);
        }

        throw new ConflictError(
          `Invoice ${invoiceId} is already ${invoice.status}`,
          { currentStatus: invoice.status }
        );
      }

      // Update invoice status
      const updatedInvoice = await InvoiceRepository.updateStatus(
        invoiceId,
        status,
        transactionId,
        paymentMethod
      );

      if (!updatedInvoice) {
        throw new NotFoundError(`Invoice ${invoiceId} not found`);
      }

      log.info('Invoice status updated successfully', {
        invoiceId,
        oldStatus: 'pending',
        newStatus: status,
      });

      // Create response
      return InvoiceFactory.createInvoiceResponse(updatedInvoice);

    } catch (error) {
      if (error instanceof NotFoundError || error instanceof ConflictError) {
        throw error;
      }

      log.error('Error processing invoice status update', error as Error, {
        invoiceId,
        status,
      });
      throw error;
    }
  }

  /**
   * Get merchant invoices
   */
  static async getMerchantInvoices(
    merchantId: string,
    status?: InvoiceStatus,
    limit: number = 50,
    skip: number = 0
  ): Promise<InvoiceResponse[]> {
    log.debug('Getting merchant invoices', { merchantId, status, limit, skip });

    try {
      let invoices: IInvoice[];

      if (status) {
        invoices = await Invoice.find({
          merchantId,
          status,
        })
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit)
          .exec();
      } else {
        invoices = await Invoice.find({ merchantId })
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit)
          .exec();
      }

      return invoices.map((invoice) => InvoiceFactory.createInvoiceResponse(invoice));

    } catch (error) {
      log.error('Error getting merchant invoices', error as Error, {
        merchantId,
        status,
      });
      throw error;
    }
  }

  /**
   * Expire pending invoices
   */
  static async expirePendingInvoices(): Promise<number> {
    log.debug('Expiring pending invoices');

    try {
      const result = await Invoice.updateMany(
        {
          status: InvoiceStatus.PENDING,
          expiresAt: { $lt: new Date() },
        },
        {
          $set: { status: InvoiceStatus.EXPIRED },
        }
      );

      const expiredCount = result.modifiedCount;

      if (expiredCount > 0) {
        log.info(`${expiredCount} invoices expired`);
      }

      return expiredCount;

    } catch (error) {
      log.error('Error expiring pending invoices', error as Error);
      throw error;
    }
  }

  /**
   * Calculate invoice summary
   */
  static async calculateSummary(merchantId: string): Promise<{
    totalAmount: number;
    totalFees: number;
    totalToReceive: number;
    invoiceCount: number;
    averageAmount: number;
  }> {
    log.debug('Calculating invoice summary', { merchantId });

    try {
      const invoices = await Invoice.find({ merchantId }).exec();

      const totalAmount = invoices.reduce((sum, invoice) => sum + invoice.amount, 0);
      const totalFees = invoices.reduce((sum, invoice) => sum + invoice.fee, 0);
      const totalToReceive = invoices.reduce((sum, invoice) => sum + invoice.amountToReceive, 0);
      const invoiceCount = invoices.length;
      const averageAmount = invoiceCount > 0 ? totalAmount / invoiceCount : 0;

      return {
        totalAmount: Math.round(totalAmount * 100) / 100,
        totalFees: Math.round(totalFees * 100) / 100,
        totalToReceive: Math.round(totalToReceive * 100) / 100,
        invoiceCount,
        averageAmount: Math.round(averageAmount * 100) / 100,
      };

    } catch (error) {
      log.error('Error calculating invoice summary', error as Error, { merchantId });
      throw error;
    }
  }
}