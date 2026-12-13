import { ApiError } from '@/core/errors/ApiError';
import { type UserDocument, UserModel } from './user.model';

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: 'user' | 'admin';
}

function toPublicUser(user: UserDocument): PublicUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  };
}

export async function createUser(input: {
  name: string;
  email: string;
  passwordHash: string;
}): Promise<PublicUser> {
  const user = await UserModel.create({
    name: input.name,
    email: input.email,
    password: input.passwordHash,
  });
  return toPublicUser(user);
}

export async function findUserByEmail(email: string): Promise<UserDocument | null> {
  return UserModel.findOne({ email });
}

export async function findUserByEmailWithPassword(
  email: string,
): Promise<UserDocument | null> {
  return UserModel.findOne({ email }).select('+password');
}

export async function getUserById(id: string): Promise<PublicUser> {
  const user = await UserModel.findById(id);
  if (!user) {
    throw ApiError.notFound('User not found');
  }
  return toPublicUser(user);
}

export async function updateUserName(id: string, name: string): Promise<PublicUser> {
  const user = await UserModel.findByIdAndUpdate(
    id,
    { name },
    { new: true, runValidators: true },
  );
  if (!user) {
    throw ApiError.notFound('User not found');
  }
  return toPublicUser(user);
}
