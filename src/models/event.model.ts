import mongoose, { Schema, type Document, type Types } from 'mongoose';

export type EventCategory =
  | 'music'
  | 'tech'
  | 'sports'
  | 'food'
  | 'art'
  | 'business'
  | 'education'
  | 'other';

export type EventStatus = 'pending' | 'approved' | 'rejected' | 'completed';

export interface EventDocument extends Document {
  title: string;
  description: string;
  category: EventCategory;
  venue: string;
  city: string;
  startsAt: Date;
  imageUrl: string | null;
  priceMinor: number;
  currency: string;
  totalSeats: number;
  availableSeats: number;
  maxPerOrder: number;
  status: EventStatus;
  rejectionReason: string | null;
  organizerId: Types.ObjectId | { _id: Types.ObjectId; id?: string; name: string };
  createdAt: Date;
  updatedAt: Date;
}

const eventSchema = new Schema<EventDocument>(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 120,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      minlength: 10,
      maxlength: 5000,
    },
    category: {
      type: String,
      enum: [
        'music',
        'tech',
        'sports',
        'food',
        'art',
        'business',
        'education',
        'other',
      ],
      required: true,
    },
    venue: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 120,
    },
    city: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 120,
    },
    startsAt: {
      type: Date,
      required: true,
    },
    imageUrl: {
      type: String,
      default: null,
    },
    priceMinor: {
      type: Number,
      required: true,
      min: 0,
    },
    currency: {
      type: String,
      required: true,
      lowercase: true,
    },
    totalSeats: {
      type: Number,
      required: true,
      min: 1,
      max: 100000,
    },
    availableSeats: {
      type: Number,
      required: true,
      min: 0,
    },
    maxPerOrder: {
      type: Number,
      default: 6,
      min: 1,
      max: 20,
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected', 'completed'],
      default: 'pending',
    },
    rejectionReason: {
      type: String,
      default: null,
    },
    organizerId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret: Record<string, unknown>) {
        ret.id = String(ret._id);
        delete ret._id;
        delete ret.__v;

        const org = ret.organizerId as
          | { _id?: unknown; id?: string; name?: string }
          | Types.ObjectId
          | undefined;
        if (org && typeof org === 'object' && 'name' in org) {
          ret.organizer = {
            id: org.id ?? String(org._id),
            name: org.name,
          };
        } else if (org) {
          ret.organizer = {
            id: String(org),
            name: '',
          };
        }
        delete ret.organizerId;

        return ret;
      },
    },
  },
);

eventSchema.index({ status: 1, startsAt: 1 });
eventSchema.index({ organizerId: 1, createdAt: -1 });
eventSchema.index({ category: 1, city: 1 });

export const EventModel = mongoose.model<EventDocument>('Event', eventSchema);
