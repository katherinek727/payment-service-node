import { Types } from 'mongoose';
import { Invoice, IInvoice } from '../Invoice';
import { InvoiceStatus, NotFoundError } from '../../types';

/**
 * Repository for invoice data access operations
 */
export class InvoiceRepository {
  /**
   * Find invoice by ID
   */
  static async findById(id: string): Promise<IInvoice | null> {
    if (!Types.ObjectId.isValid(id)) {
      return null;
    }
    return Invoice.findById(id);
  }

  /**
   * Find invoice by ID with merchant population
   */
  static async findByIdWithMerchant(id: string): Promise<IInvoice | null> {
    if (!Types.ObjectId.isValid(id)) {
      return null;
    }
    return Invoice.findById(id).populate('merchantId');
  }

  /**
   * Find invoice by invoice number
   */
  static async findByInvoiceNumber(invoiceNumber: string): Promise<IInvoice | null> {
    return Invoice.findOne({ invoiceNumber });
  }

  /**
   * Find invoice by invoice number and merchant ID
   */
  static async findByInvoiceNumberAndMerchant(
    invoiceNumber: string,
    merchantId: Types.ObjectId | string
  ): Promise<IInvoice | null> {
    return Invoice.findByInvoiceNumberAndMerchant(invoiceNumber, merchantId);
  }

  /**
   * Create a new invoice
   */
  static async create(invoice: IInvoice): Promise<IInvoice> {
    return invoice.save();
  }

  /**
   * Update invoice status
   */
  static async updateStatus(
    invoiceId: string,
    status: InvoiceStatus,
    transactionId?: string,
    paymentMethod?: string
  ): Promise<IInvoice | null> {
    const updateData: any = { status };

    if (transactionId) {
      updateData.transactionId = transactionId;
    }

    if (paymentMethod) {
      updateData.paymentMethod = paymentMethod;
    }

    return Invoice.findByIdAndUpdate(
      invoiceId,
      updateData,
      { new: true, runValidators: true }
    );
  }

  /**
   * Find pending invoices for a merchant
   */
  static async findPendingInvoices(
    merchantId: Types.ObjectId | string,
    limit: number = 50,
    skip: number = 0
  ): Promise<IInvoice[]> {
    return Invoice.findPendingInvoicesByMerchant(merchantId, limit, skip);
  }

  /**
   * Find invoices by status
   */
  static async findByStatus(
    status: InvoiceStatus,
    limit: number = 100,
    skip: number = 0
  ): Promise<IInvoice[]> {
    return Invoice.find({ status })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);
  }

  /**
   * Check if invoice can be updated (not already in terminal state)
   */
  static async canUpdateStatus(invoiceId: string): Promise<boolean> {
    const invoice = await Invoice.findById(invoiceId).select('status');
    
    if (!invoice) {
      throw new NotFoundError(`Invoice ${invoiceId} not found`);
    }

    // Cannot update if already paid or failed
    return ![InvoiceStatus.PAID, InvoiceStatus.FAILED].includes(invoice.status);
  }

  /**
   * Increment webhook attempts count
   */
  static async incrementWebhookAttempts(
    invoiceId: string,
    lastWebhookAttempt: Date = new Date()
  ): Promise<IInvoice | null> {
    return Invoice.findByIdAndUpdate(
      invoiceId,
      {
        $inc: { webhookAttempts: 1 },
        $set: { lastWebhookAttempt },
      },
      { new: true }
    );
  }
}