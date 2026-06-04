import { Schema, model, Document } from 'mongoose';

/**
 * Webhook nonce document interface
 * Used to prevent replay attacks on webhooks
 */
export interface IWebhookNonce extends Document {
  _id: string;
  nonce: string;
  invoiceId: string;
  timestamp: number;
  processed: boolean;
  createdAt: Date;
}

/**
 * Webhook nonce schema definition
 */
const webhookNonceSchema = new Schema<IWebhookNonce>(
  {
    nonce: {
      type: String,
      required: [true, 'Nonce is required'],
      unique: true,
      index: true,
    },
    invoiceId: {
      type: String,
      required: [true, 'Invoice ID is required'],
      index: true,
    },
    timestamp: {
      type: Number,
      required: [true, 'Timestamp is required'],
      index: true,
    },
    processed: {
      type: Boolean,
      default: false,
      index: true,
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
 * Index for TTL cleanup (clean up nonces older than 1 hour)
 */
webhookNonceSchema.index({ createdAt: 1 }, { expireAfterSeconds: 3600 });

/**
 * Static method to check if nonce exists
 */
webhookNonceSchema.statics.nonceExists = async function (
  nonce: string
): Promise<boolean> {
  const count = await this.countDocuments({ nonce });
  return count > 0;
};

/**
 * Static method to mark nonce as processed
 */
webhookNonceSchema.statics.markAsProcessed = async function (
  nonce: string,
  invoiceId: string
): Promise<boolean> {
  const result = await this.updateOne(
    { nonce, invoiceId },
    { $set: { processed: true } }
  );
  return result.modifiedCount > 0;
};

/**
 * Webhook nonce model
 */
export const WebhookNonce = model<IWebhookNonce>('WebhookNonce', webhookNonceSchema);