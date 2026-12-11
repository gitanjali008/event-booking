import { User } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { prisma } from '../../db/prisma';
import { AppError } from '../../errors/AppError';
import { LoginInput, RegisterInput } from './auth.schemas';
import { signToken } from './token';

const PASSWORD_HASH_ROUNDS = 10;

/** A user as the API shows it: never includes the password hash. */
export type PublicUser = Omit<User, 'passwordHash'>;

export interface AuthResult {
  token: string;
  user: PublicUser;
}

function toPublicUser({ passwordHash: _passwordHash, ...user }: User): PublicUser {
  return user;
}

/** What register and login both return: a fresh token plus the safe user details. */
function buildAuthResult(user: User): AuthResult {
  return { token: signToken({ userId: user.id, role: user.role }), user: toPublicUser(user) };
}

export async function register(input: RegisterInput): Promise<AuthResult> {
  const existing = await prisma.user.findUnique({ where: { email: input.email } });
  if (existing) {
    throw AppError.conflict('This email is already registered');
  }

  // Every new account is a normal user. Admins are created with the seed script.
  const user = await prisma.user.create({
    data: {
      name: input.name,
      email: input.email,
      passwordHash: await bcrypt.hash(input.password, PASSWORD_HASH_ROUNDS),
    },
  });

  return buildAuthResult(user);
}

export async function login(input: LoginInput): Promise<AuthResult> {
  const user = await prisma.user.findUnique({ where: { email: input.email } });
  const passwordMatches = user !== null && (await bcrypt.compare(input.password, user.passwordHash));

  // Same message for "no such user" and "wrong password", so attackers cannot discover which emails exist.
  if (!user || !passwordMatches) {
    throw AppError.unauthorized('Invalid email or password');
  }

  return buildAuthResult(user);
}
