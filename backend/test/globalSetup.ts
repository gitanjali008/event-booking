import { execSync } from 'node:child_process';

/**
 * Runs once before the whole test suite:
 * creates the SQLite test database (or syncs it) from the Prisma schema.
 */
export default function setup(): void {
  execSync('npx prisma db push --skip-generate', {
    stdio: 'ignore',
    env: { ...process.env, DATABASE_URL: 'file:./test.db' },
  });
}
