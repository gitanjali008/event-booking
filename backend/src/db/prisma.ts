import { PrismaClient } from '@prisma/client';
import { env } from '../config/env';

/** One shared database client for the whole app. */
export const prisma = new PrismaClient({ datasourceUrl: env.databaseUrl });
