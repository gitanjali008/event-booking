/**
 * Creates the first admin account and a few sample events.
 * Run with: npm run db:seed   (safe to run more than once)
 */
import bcrypt from 'bcryptjs';
import { prisma } from '../src/db/prisma';

const DAY = 24 * 60 * 60 * 1000;
const inDays = (days: number, hour = 19) => {
  const date = new Date(Date.now() + days * DAY);
  date.setHours(hour, 0, 0, 0);
  return date;
};

const sampleEvents = [
  { code: 'CONC-001', name: 'Arijit Singh Live', venue: 'Jawaharlal Nehru Stadium, Delhi', category: 'concert', startsAt: inDays(12), price: 2999, seatsAvailable: 250 },
  { code: 'CONF-001', name: 'React India Summit', venue: 'Goa Convention Centre, Goa', category: 'conference', startsAt: inDays(20, 10), price: 1499, seatsAvailable: 120 },
  { code: 'SPRT-001', name: 'Bengaluru vs Mumbai T20', venue: 'M. Chinnaswamy Stadium, Bengaluru', category: 'sports', startsAt: inDays(8, 18), price: 1200, seatsAvailable: 400 },
  { code: 'THTR-001', name: 'Mughal-e-Azam: The Musical', venue: 'NCPA, Mumbai', category: 'theatre', startsAt: inDays(15), price: 1800, seatsAvailable: 80 },
  { code: 'CONF-002', name: 'AI & Craft Meetup', venue: 'Incubation Hub, Ahmedabad', category: 'conference', startsAt: inDays(5, 11), price: 0, seatsAvailable: 3 },
];

async function main(): Promise<void> {
  const email = (process.env.ADMIN_EMAIL ?? 'admin@example.com').toLowerCase();
  const password = process.env.ADMIN_PASSWORD ?? 'Admin@123';

  await prisma.user.upsert({
    where: { email },
    update: { role: 'ADMIN' },
    create: { name: 'Admin', email, role: 'ADMIN', passwordHash: await bcrypt.hash(password, 10) },
  });
  console.log(`Admin ready: ${email}`);

  for (const event of sampleEvents) {
    await prisma.event.upsert({ where: { code: event.code }, update: {}, create: event });
  }
  console.log(`${sampleEvents.length} sample events ready`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
