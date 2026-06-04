import { Types } from 'mongoose';
import { Invoice, IInvoice } from '../Invoice';
import { CreateInvoiceRequest, Currency, InvoiceStatus } from '../../types';

/**
 * Factory for creating invoice instances
 */
export class InvoiceFactory {
  /**
   * Create a new invoice from request data
   */
  static createInvoice(
    data: CreateInvoiceRequest,
    merchantId: Types.ObjectId,
    feePercent: number
  ): IInvoice {
    // Calculate fee and amount to receive
    const fee = data.amount * (feePercent / 100);
    const amountToReceive = data.amount - fee;

    // Create invoice instance
    const invoice = new Invoice({
      amount: data.amount,
      currency: data.currency,
      fee: Math.round(fee * 100) / 100,
      amountToReceive: Math.round(amountToReceive * 100) / 100,
      feePercent,
      merchantId,
      status: InvoiceStatus.PENDING,
      description: data.description,
      metadata: data.metadata,
    });

    return invoice;
  }

  /**
   * Create invoice response DTO
   */
  static createInvoiceResponse(invoice: IInvoice) {
    return {
      id: invoice._id.toString(),
      invoiceNumber: invoice.invoiceNumber,
      amount: invoice.amount,
      currency: invoice.currency,
      fee: invoice.fee,
      amountToReceive: invoice.amountToReceive,
      merchantId: invoice.merchantId.toString(),
      status: invoice.status,
      feePercent: invoice.feePercent,
      description: invoice.description,
      metadata: invoice.metadata,
      expiresAt: invoice.expiresAt,
      createdAt: invoice.createdAt,
      updatedAt: invoice.updatedAt,
    };
  }

  /**
   * Calculate fee and amount to receive
   */
  static calculateFee(
    amount: number,
    feePercent: number
  ): { fee: number; amountToReceive: number } {
    const fee = amount * (feePercent / 100);
    const amountToReceive = amount - fee;

    return {
      fee: Math.round(fee * 100) / 100,
      amountToReceive: Math.round(amountToReceive * 100) / 100,
    };
  }
}