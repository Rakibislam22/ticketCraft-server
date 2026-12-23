import mongoose, { Schema, type Document, type Types } from 'mongoose';

export type OrderStatus = 'pending' | 'paid' | 'cancelled' | 'expired';
export type PaymentStatus = 'unpaid' | 'paid';

export interface OrderDocument extends Document {
  userId: Types.ObjectId | { _id: Types.ObjectId; id?: string; name: string; email: string };
  eventId:
    | Types.ObjectId
    | {
        _id: Types.ObjectId;
        id?: string;
        title: string;
        startsAt: Date;
        venue: string;
        city: string;
        imageUrl: string | null;
        organizerId?: Types.ObjectId;
      };
  quantity: number;
  unitPriceMinor: number;
  totalMinor: number;
  currency: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  expiresAt: Date | null;
  paidAt: Date | null;
  ticketCodes: string[];
  stripeSessionId?: string;
  checkoutUrl?: string;
  createdAt: Date;
  updatedAt: Date;
}

const orderSchema = new Schema<OrderDocument>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    eventId: {
      type: Schema.Types.ObjectId,
      ref: 'Event',
      required: true,
      index: true,
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
    },
    unitPriceMinor: {
      type: Number,
      required: true,
      min: 0,
    },
    totalMinor: {
      type: Number,
      required: true,
      min: 0,
    },
    currency: {
      type: String,
      required: true,
      lowercase: true,
    },
    status: {
      type: String,
      enum: ['pending', 'paid', 'cancelled', 'expired'],
      default: 'pending',
    },
    paymentStatus: {
      type: String,
      enum: ['unpaid', 'paid'],
      default: 'unpaid',
    },
    expiresAt: {
      type: Date,
      default: null,
    },
    paidAt: {
      type: Date,
      default: null,
    },
    ticketCodes: {
      type: [String],
      default: [],
    },
    stripeSessionId: {
      type: String,
      unique: true,
      sparse: true,
    },
    checkoutUrl: {
      type: String,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret: Record<string, unknown>) {
        ret.id = String(ret._id);
        delete ret._id;
        delete ret.__v;

        const ev = ret.eventId as
          | {
              _id?: unknown;
              id?: string;
              title?: string;
              startsAt?: Date;
              venue?: string;
              city?: string;
              imageUrl?: string | null;
            }
          | Types.ObjectId
          | undefined;
        if (ev && typeof ev === 'object' && 'title' in ev) {
          ret.event = {
            id: ev.id ?? String(ev._id),
            title: ev.title,
            startsAt: ev.startsAt,
            venue: ev.venue,
            city: ev.city,
            imageUrl: ev.imageUrl ?? null,
          };
        }
        delete ret.eventId;

        const usr = ret.userId as
          | { _id?: unknown; id?: string; name?: string; email?: string }
          | Types.ObjectId
          | undefined;
        if (usr && typeof usr === 'object' && 'email' in usr) {
          ret.user = {
            id: usr.id ?? String(usr._id),
            name: usr.name,
            email: usr.email,
          };
        }
        delete ret.userId;

        return ret;
      },
    },
  },
);

orderSchema.index({ userId: 1, createdAt: -1 });
orderSchema.index({ eventId: 1, status: 1 });
orderSchema.index({ status: 1, expiresAt: 1 });

export const OrderModel = mongoose.model<OrderDocument>('Order', orderSchema);
