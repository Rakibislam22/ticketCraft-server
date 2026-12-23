import mongoose from 'mongoose';
import { AppError } from '../../lib/app-error.ts';
import { buildPaginationMeta, parsePagination } from '../../lib/pagination.ts';
import { escapeRegex } from '../../lib/regex.ts';
import { EventModel } from '../../models/event.model.ts';
import { UserModel, type UserRole, type UserStatus } from '../../models/user.model.ts';
import type {
  ListAdminEventsQuery,
  ListAdminUsersQuery,
  UpdateEventStatusInput,
} from './admin.schema.ts';

export async function listUsersForAdmin(query: ListAdminUsersQuery) {
  const { page, limit, skip } = parsePagination(query.page, query.limit);

  const filter: Record<string, unknown> = {};
  if (query.role) {
    filter.role = query.role;
  }
  if (query.status) {
    filter.status = query.status;
  }
  if (query.q) {
    const pattern = new RegExp(escapeRegex(query.q), 'i');
    filter.$or = [{ name: pattern }, { email: pattern }];
  }

  const [users, total] = await Promise.all([
    UserModel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    UserModel.countDocuments(filter),
  ]);

  return {
    data: users.map((u) => u.toJSON()),
    meta: buildPaginationMeta(page, limit, total),
  };
}

export async function updateUserRoleByAdmin(
  adminId: string,
  targetUserId: string,
  role: UserRole,
) {
  if (!mongoose.isValidObjectId(targetUserId)) {
    throw new AppError('VALIDATION_ERROR', 400, 'Invalid user id.');
  }

  if (adminId === targetUserId) {
    throw new AppError('CONFLICT', 409, 'You cannot change your own role.');
  }

  const target = await UserModel.findById(targetUserId);
  if (!target) {
    throw new AppError('NOT_FOUND', 404, 'User not found.');
  }

  if (target.role === 'admin' && role !== 'admin') {
    const adminCount = await UserModel.countDocuments({ role: 'admin' });
    if (adminCount <= 1) {
      throw new AppError(
        'CONFLICT',
        409,
        'Cannot remove the last admin account.',
      );
    }
  }

  target.role = role;
  await target.save();
  return target.toJSON();
}

export async function updateUserStatusByAdmin(
  adminId: string,
  targetUserId: string,
  status: UserStatus,
) {
  if (!mongoose.isValidObjectId(targetUserId)) {
    throw new AppError('VALIDATION_ERROR', 400, 'Invalid user id.');
  }

  if (adminId === targetUserId) {
    throw new AppError(
      'CONFLICT',
      409,
      'You cannot block or unblock your own account.',
    );
  }

  const target = await UserModel.findByIdAndUpdate(
    targetUserId,
    { status },
    { new: true, runValidators: true },
  );

  if (!target) {
    throw new AppError('NOT_FOUND', 404, 'User not found.');
  }

  return target.toJSON();
}

export async function listEventsForAdmin(query: ListAdminEventsQuery) {
  const { page, limit, skip } = parsePagination(query.page, query.limit, 50);
  const filter: Record<string, unknown> = {};

  if (query.status) {
    filter.status = query.status;
  }
  if (query.q) {
    const pattern = new RegExp(escapeRegex(query.q), 'i');
    filter.$or = [{ title: pattern }, { venue: pattern }, { city: pattern }];
  }

  const [events, total] = await Promise.all([
    EventModel.find(filter)
      .populate('organizerId', 'name')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    EventModel.countDocuments(filter),
  ]);

  return {
    data: events.map((e) => e.toJSON()),
    meta: buildPaginationMeta(page, limit, total),
  };
}

export async function updateEventStatusByAdmin(
  eventId: string,
  input: UpdateEventStatusInput,
) {
  if (!mongoose.isValidObjectId(eventId)) {
    throw new AppError('NOT_FOUND', 404, 'Event not found.');
  }

  const event = await EventModel.findById(eventId);
  if (!event) {
    throw new AppError('NOT_FOUND', 404, 'Event not found.');
  }

  if (event.status !== 'pending') {
    throw new AppError(
      'INVALID_STATE',
      409,
      'Only pending events can be approved or rejected.',
    );
  }

  event.status = input.status;
  event.rejectionReason =
    input.status === 'rejected' ? (input.reason ?? null) : null;
  await event.save();
  await event.populate('organizerId', 'name');
  return event.toJSON();
}
