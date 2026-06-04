import { Schema, model, Document } from 'mongoose';
import { Currency } from '../types';

/**
 * Merchant document interface
 */
export interface IMerchant extends Document {
  _id: string;
  name: string;
  email: string;
  isActive: boolean;
  feePercent: number;
  allowedCurrencies: Currency[];
  webhookUrl?: string;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Merchant schema definition
 */
const merchantSchema = new Schema<IMerchant>(
  {
    name: {
      type: String,
      required: [true, 'Merchant name is required'],
      trim: true,
      minlength: [2, 'Merchant name must be at least 2 characters'],
      maxlength: [100, 'Merchant name cannot exceed 100 characters'],
    },
    email: {
      type: String,
      required: [true, 'Merchant email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email address'],
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    feePercent: {
      type: Number,
      required: [true, 'Fee percent is required'],
      min: [0, 'Fee percent cannot be negative'],
      max: [100, 'Fee percent cannot exceed 100%'],
      default: 2.9, // 2.9%
    },
    allowedCurrencies: {
      type: [String],
      required: [true, 'Allowed currencies are required'],
      enum: {
        values: Object.values(Currency),
        message: '{VALUE} is not a supported currency',
      },
      default: [Currency.USD],
    },
    webhookUrl: {
      type: String,
      validate: {
        validator: (v: string) => {
          if (!v) return true; // Optional field
          try {
            new URL(v);
            return true;
          } catch {
            return false;
          }
        },
        message: 'Please provide a valid URL',
      },
    },
  },
  {
    timestamps: true,
    versionKey: false,
    toJSON: {
      transform: (_, ret) => {
        ret.id = ret._id;
        delete ret._id;
        return ret;
      },
    },
    toObject: {
      transform: (_, ret) => {
        ret.id = ret._id;
        delete ret._id;
        return ret;
      },
    },
  }
);

/**
 * Indexes for performance
 */
merchantSchema.index({ email: 1 }, { unique: true });
merchantSchema.index({ isActive: 1 });
merchantSchema.index({ createdAt: -1 });

/**
 * Pre-save middleware for validation
 */
merchantSchema.pre('save', function (next) {
  // Ensure feePercent is rounded to 2 decimal places
  if (this.feePercent !== undefined) {
    this.feePercent = Math.round(this.feePercent * 100) / 100;
  }

  // Ensure allowedCurrencies is unique
  if (this.allowedCurrencies) {
    this.allowedCurrencies = Array.from(new Set(this.allowedCurrencies));
  }

  next();
});

/**
 * Merchant model
 */
export const Merchant = model<IMerchant>('Merchant', merchantSchema);