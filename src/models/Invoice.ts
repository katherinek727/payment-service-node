import { Schema, model, Document, Types } from 'mongoose';
import { Currency, InvoiceStatus } from '../types';

/**
 * Invoice document interface
 */
export interface IInvoice extends Document {
  _id: string;
  invoiceNumber: string;
  amount: number;
  currency: Currency;
  fee: number;
  amountToReceive: number;
  feePercent: number;
  merchantId: Types.ObjectId;
  status: InvoiceStatus;
  description?: string;
  metadata?: Record<string, any>;
  transactionId?: string;
  paymentMethod?: string;
  paidAt?: Date;
  failedAt?: Date;
  webhookAttempts: number;
  lastWebhookAttempt?: Date;
  expiresAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Invoice schema definition
 */
const invoiceSchema = new Schema<IInvoice>(
  {
    invoiceNumber: {
      type: String,
      required: [true, 'Invoice number is required'],
      unique: true,
      index: true,
    },
    amount: {
      type: Number,
      required: [true, 'Amount is required'],
      min: [0.01, 'Amount must be at least 0.01'],
      max: [1000000, 'Amount cannot exceed 1,000,000'],
    },
    currency: {
      type: String,
      required: [true, 'Currency is required'],
      enum: {
        values: Object.values(Currency),
        message: '{VALUE} is not a supported currency',
      },
    },
    fee: {
      type: Number,
      required: [true, 'Fee is required'],
      min: [0, 'Fee cannot be negative'],
    },
    amountToReceive: {
      type: Number,
      required: [true, 'Amount to receive is required'],
      min: [0, 'Amount to receive cannot be negative'],
    },
    feePercent: {
      type: Number,
      required: [true, 'Fee percent is required'],
      min: [0, 'Fee percent cannot be negative'],
      max: [100, 'Fee percent cannot exceed 100%'],
    },
    merchantId: {
      type: Schema.Types.ObjectId,
      ref: 'Merchant',
      required: [true, 'Merchant ID is required'],
      index: true,
    },
    status: {
      type: String,
      required: [true, 'Status is required'],
      enum: {
        values: Object.values(InvoiceStatus),
        message: '{VALUE} is not a valid status',
      },
      default: InvoiceStatus.PENDING,
    },
    description: {
      type: String,
      maxlength: [500, 'Description cannot exceed 500 characters'],
    },
    metadata: {
      type: Schema.Types.Mixed,
      default: {},
    },
    transactionId: {
      type: String,
      index: true,
    },
    paymentMethod: {
      type: String,
      maxlength: [50, 'Payment method cannot exceed 50 characters'],
    },
    paidAt: {
      type: Date,
    },
    failedAt: {
      type: Date,
    },
    webhookAttempts: {
      type: Number,
      default: 0,
      min: [0, 'Webhook attempts cannot be negative'],
    },
    lastWebhookAttempt: {
      type: Date,
    },
    expiresAt: {
      type: Date,
      index: true,
      expires: 86400, // 24 hours in seconds
    },
  },
  {
    timestamps: true,
    versionKey: false,
    toJSON: {
      transform: (_, ret) => {
        ret.id = ret._id;
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
    toObject: {
      transform: (_, ret) => {
        ret.id = ret._id;
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

/**
 * Compound indexes for performance
 */
invoiceSchema.index({ merchantId: 1, status: 1 });
invoiceSchema.index({ merchantId: 1, createdAt: -1 });
invoiceSchema.index({ status: 1, createdAt: -1 });
invoiceSchema.index({ invoiceNumber: 1, merchantId: 1 });

/**
 * Pre-save middleware for validation and calculations
 */
invoiceSchema.pre('save', async function (next) {
  // Generate invoice number if not present
  if (!this.invoiceNumber) {
    const timestamp = Date.now().toString().slice(-6);
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    this.invoiceNumber = `INV-${timestamp}-${random}`;
  }

  // Round monetary values to 2 decimal places
  if (this.amount !== undefined) {
    this.amount = Math.round(this.amount * 100) / 100;
  }
  
  if (this.fee !== undefined) {
    this.fee = Math.round(this.fee * 100) / 100;
  }
  
  if (this.amountToReceive !== undefined) {
    this.amountToReceive = Math.round(this.amountToReceive * 100) / 100;
  }

  // Ensure feePercent is rounded to 2 decimal places
  if (this.feePercent !== undefined) {
    this.feePercent = Math.round(this.feePercent * 100) / 100;
  }

  // Set expiresAt if not set (default 24 hours)
  if (!this.expiresAt && this.status === InvoiceStatus.PENDING) {
    this.expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
  }

  // Update status timestamps
  if (this.isModified('status')) {
    const now = new Date();
    
    if (this.status === InvoiceStatus.PAID && !this.paidAt) {
      this.paidAt = now;
    } else if (this.status === InvoiceStatus.FAILED && !this.failedAt) {
      this.failedAt = now;
    }
  }

  next();
});

/**
 * Static method to find by invoice number and merchant ID
 */
invoiceSchema.statics.findByInvoiceNumberAndMerchant = async function (
  invoiceNumber: string,
  merchantId: Types.ObjectId | string
): Promise<IInvoice | null> {
  return this.findOne({ invoiceNumber, merchantId });
};

/**
 * Static method to find pending invoices for a merchant
 */
invoiceSchema.statics.findPendingInvoicesByMerchant = async function (
  merchantId: Types.ObjectId | string,
  limit: number = 50,
  skip: number = 0
): Promise<IInvoice[]> {
  return this.find({
    merchantId,
    status: InvoiceStatus.PENDING,
    expiresAt: { $gt: new Date() },
  })
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);
};

/**
 * Invoice model
 */
export const Invoice = model<IInvoice>('Invoice', invoiceSchema);