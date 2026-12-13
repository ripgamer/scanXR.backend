import bcrypt from 'bcryptjs';
import jwt, { type SignOptions } from 'jsonwebtoken';
import { env } from '@/core/config/env';
import { ApiError } from '@/core/errors/ApiError';
import {
  createUser,
  findUserByEmail,
  findUserByEmailWithPassword,
  type PublicUser,
} from '@/modules/users/user.service';

export interface AuthResult {
  token: string;
  user: PublicUser;
}

function signToken(id: string, role: 'user' | 'admin'): string {
  return jwt.sign({ sub: id, role }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN as SignOptions['expiresIn'],
  });
}

export async function register(input: {
  name: string;
  email: string;
  password: string;
}): Promise<AuthResult> {
  const existing = await findUserByEmail(input.email);
  if (existing) {
    throw ApiError.conflict('Email already registered');
  }

  const passwordHash = await bcrypt.hash(input.password, 10);
  const user = await createUser({
    name: input.name,
    email: input.email,
    passwordHash,
  });

  const token = signToken(user.id, user.role);
  return { token, user };
}

export async function login(input: {
  email: string;
  password: string;
}): Promise<AuthResult> {
  const user = await findUserByEmailWithPassword(input.email);
  if (!user) {
    throw ApiError.unauthorized('Invalid email or password');
  }

  const isMatch = await bcrypt.compare(input.password, user.password);
  if (!isMatch) {
    throw ApiError.unauthorized('Invalid email or password');
  }

  const publicUser: PublicUser = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  };

  const token = signToken(publicUser.id, publicUser.role);
  return { token, user: publicUser };
}
