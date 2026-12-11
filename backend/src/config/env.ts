import dotenv from 'dotenv';
import path from 'node:path';

// Tests use their own database and secret, kept in .env.test.
dotenv.config({ path: process.env.NODE_ENV === 'test' ? '.env.test' : '.env', quiet: true });

function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export const env = {
  databaseUrl: required('DATABASE_URL'),
  jwtSecret: required('JWT_SECRET'),
  port: Number(process.env.PORT ?? 4000),
  clientUrl: process.env.CLIENT_URL ?? 'http://localhost:5173',
  // Folder with the built React app (frontend/dist). Set in production so one service serves both.
  frontendDir: process.env.FRONTEND_DIST ? path.resolve(process.env.FRONTEND_DIST) : undefined,
};
