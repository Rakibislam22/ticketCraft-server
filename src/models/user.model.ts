import mongoose, { Schema, type Document } from 'mongoose';

export type UserRole = 'attendee' | 'organizer' | 'admin';
export type UserStatus = 'active' | 'blocked';
export type AuthProvider = 'password' | 'google';

export interface UserDocument extends Document {
  name: string;
  email: string;
  passwordHash?: string;
  role: UserRole;
  status: UserStatus;
  photoUrl: string | null;
  authProvider: AuthProvider;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<UserDocument>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 60,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: {
      type: String,
      select: false,
    },
    role: {
      type: String,
      enum: ['attendee', 'organizer', 'admin'],
      default: 'attendee',
    },
    status: {
      type: String,
      enum: ['active', 'blocked'],
      default: 'active',
    },
    photoUrl: {
      type: String,
      default: null,
    },
    authProvider: {
      type: String,
      enum: ['password', 'google'],
      default: 'password',
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret: Record<string, unknown>) {
        ret.id = String(ret._id);
        delete ret._id;
        delete ret.__v;
        delete ret.passwordHash;
        return ret;
      },
    },
  },
);

export const UserModel = mongoose.model<UserDocument>('User', userSchema);
