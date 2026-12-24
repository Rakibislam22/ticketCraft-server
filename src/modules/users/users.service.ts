import { AppError } from '../../lib/app-error.ts';
import { UserModel } from '../../models/user.model.ts';
import type { UpdateMeInput } from './users.schema.ts';

export async function updateCurrentUser(userId: string, input: UpdateMeInput) {
  const updates: Record<string, unknown> = {};
  if (input.name !== undefined) {
    updates.name = input.name;
  }
  if (input.photoUrl !== undefined) {
    updates.photoUrl = input.photoUrl;
  }

  const user = await UserModel.findByIdAndUpdate(userId, updates, {
    returnDocument: 'after',
    runValidators: true,
  });

  if (!user) {
    throw new AppError('NOT_FOUND', 404, 'User not found.');
  }

  return user.toJSON();
}
