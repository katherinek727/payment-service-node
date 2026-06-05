import { Types } from 'mongoose';
import { Merchant, IMerchant } from '../models/Merchant';
import { Currency, ValidationError, NotFoundError } from '../types';
import { InvoiceRepository } from '../models/repositories/InvoiceRepository';
import { log } from '../utils/logger';

/**
 * Merchant service for business logic
 */
export class MerchantService {
  /**
   * Find merchant by ID
   */
  static async findById(merchantId: string): Promise<IMerchant | null> {
    if (!Types.ObjectId.isValid(merchantId)) {
      return null;
    }

    try {
      const merchant = await Merchant.findById(merchantId);
      
      if (!merchant) {
        log.debug(`Merchant not found: ${merchantId}`);
      }

      return merchant;
    } catch (error) {
      log.error('Error finding merchant', error as Error, { merchantId });
      throw error;
    }
  }

  /**
   * Find merchant by email
   */
  static async findByEmail(email: string): Promise<IMerchant | null> {
    try {
      const merchant = await Merchant.findOne({ email: email.toLowerCase().trim() });
      return merchant;
    } catch (error) {
      log.error('Error finding merchant by email', error as Error, { email });
      throw error;
    }
  }

  /**
   * Validate merchant is active and can process invoices
   */
  static async validateMerchant(
    merchantId: string,
    currency: Currency
  ): Promise<IMerchant> {
    const merchant = await this.findById(merchantId);

    if (!merchant) {
      throw new NotFoundError(`Merchant ${merchantId} not found`);
    }

    if (!merchant.isActive) {
      throw new ValidationError(
        `Merchant ${merchantId} is not active`,
        { merchantId, isActive: merchant.isActive }
      );
    }

    if (!merchant.allowedCurrencies.includes(currency)) {
      throw new ValidationError(
        `Merchant ${merchantId} does not support currency ${currency}`,
        { merchantId, currency, allowedCurrencies: merchant.allowedCurrencies }
      );
    }

    return merchant;
  }

  /**
   * Get merchant fee percent
   */
  static async getFeePercent(merchantId: string): Promise<number> {
    const merchant = await this.findById(merchantId);
    
    if (!merchant) {
      throw new NotFoundError(`Merchant ${merchantId} not found`);
    }

    return merchant.feePercent;
  }

  /**
   * Get merchant statistics
   */
  static async getStatistics(merchantId: string): Promise<{
    totalInvoices: number;
    pendingInvoices: number;
    paidInvoices: number;
    failedInvoices: number;
    totalAmount: number;
    totalFees: number;
  }> {
    try {
      const [pendingInvoices, allInvoices] = await Promise.all([
        InvoiceRepository.findPendingInvoices(merchantId, 1000),
        InvoiceRepository.findByStatus('paid' as any, 1000),
      ]);

      const totalInvoices = allInvoices.length;
      const pendingCount = pendingInvoices.length;
      const paidInvoices = allInvoices.length;
      const failedInvoices = 0; // Would need to query by status

      const totalAmount = allInvoices.reduce((sum, invoice) => sum + invoice.amount, 0);
      const totalFees = allInvoices.reduce((sum, invoice) => sum + invoice.fee, 0);

      return {
        totalInvoices,
        pendingInvoices: pendingCount,
        paidInvoices,
        failedInvoices,
        totalAmount,
        totalFees,
      };
    } catch (error) {
      log.error('Error getting merchant statistics', error as Error, { merchantId });
      throw error;
    }
  }

  /**
   * Create a new merchant
   */
  static async createMerchant(data: {
    name: string;
    email: string;
    feePercent?: number;
    allowedCurrencies?: Currency[];
    webhookUrl?: string;
  }): Promise<IMerchant> {
    try {
      // Check if merchant with email already exists
      const existingMerchant = await this.findByEmail(data.email);
      if (existingMerchant) {
        throw new ValidationError(`Merchant with email ${data.email} already exists`);
      }

      const merchant = new Merchant({
        name: data.name.trim(),
        email: data.email.toLowerCase().trim(),
        feePercent: data.feePercent || 2.9,
        allowedCurrencies: data.allowedCurrencies || [Currency.USD],
        webhookUrl: data.webhookUrl,
      });

      await merchant.save();

      log.info('Merchant created successfully', {
        merchantId: merchant._id,
        email: merchant.email,
      });

      return merchant;
    } catch (error) {
      log.error('Error creating merchant', error as Error, { data });
      throw error;
    }
  }

  /**
   * Update merchant settings
   */
  static async updateMerchant(
    merchantId: string,
    updates: Partial<{
      name: string;
      feePercent: number;
      allowedCurrencies: Currency[];
      webhookUrl: string;
      isActive: boolean;
    }>
  ): Promise<IMerchant | null> {
    if (!Types.ObjectId.isValid(merchantId)) {
      throw new ValidationError(`Invalid merchant ID: ${merchantId}`);
    }

    try {
      const merchant = await Merchant.findByIdAndUpdate(
        merchantId,
        { $set: updates },
        { new: true, runValidators: true }
      );

      if (!merchant) {
        throw new NotFoundError(`Merchant ${merchantId} not found`);
      }

      log.info('Merchant updated successfully', {
        merchantId: merchant._id,
        updates,
      });

      return merchant;
    } catch (error) {
      log.error('Error updating merchant', error as Error, { merchantId, updates });
      throw error;
    }
  }

  /**
   * Get merchant summary
   */
  static async getMerchantSummary(merchantId: string): Promise<{
    merchant: IMerchant;
    statistics: {
      totalInvoices: number;
      pendingInvoices: number;
      paidInvoices: number;
      failedInvoices: number;
      totalAmount: number;
      totalFees: number;
    };
  }> {
    const [merchant, statistics] = await Promise.all([
      this.findById(merchantId),
      this.getStatistics(merchantId),
    ]);

    if (!merchant) {
      throw new NotFoundError(`Merchant ${merchantId} not found`);
    }

    return {
      merchant,
      statistics,
    };
  }
}