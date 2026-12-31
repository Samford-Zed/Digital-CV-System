import 'dotenv/config';
import { randomBytes } from 'node:crypto';
import argon2 from 'argon2';
import { PrismaClient, RoleName } from '@prisma/client';
const prisma = new PrismaClient();
const roles: RoleName[] = ['STUDENT', 'SUPERVISOR', 'EXAMINER', 'RECRUITER', 'ADMIN'];
async function main() {
  for (const name of roles) await prisma.role.upsert({ where: { name }, update: {}, create: { name } });
  if (process.env.NODE_ENV === 'production') throw new Error('Development seed accounts are disabled in production.');
  const supplied = process.env.SEED_PASSWORD?.trim() || undefined;
  if (supplied && supplied.length < 12) throw new Error('SEED_PASSWORD must be at least 12 characters.');
  const accounts = [] as { email: string; password: string; role: RoleName }[];
  for (const role of roles) {
    const email = `${role.toLowerCase()}@credicv.local`;
    const password = supplied ?? `Tmp-${randomBytes(16).toString('base64url')}!`;
    const passwordHash = await argon2.hash(password, { type: argon2.argon2id });
    const user = await prisma.user.upsert({ where: { email }, update: { passwordHash, emailVerifiedAt: new Date(), accountStatus: 'ACTIVE' }, create: { firstName: role.charAt(0) + role.slice(1).toLowerCase(), lastName: 'Demo', email, passwordHash, emailVerifiedAt: new Date(), accountStatus: 'ACTIVE' } });
    const roleRow = await prisma.role.findUniqueOrThrow({ where: { name: role } });
    await prisma.userRole.upsert({ where: { userId_roleId: { userId: user.id, roleId: roleRow.id } }, update: {}, create: { userId: user.id, roleId: roleRow.id } });
    accounts.push({ email, password, role });
  }
  console.info('Development accounts (temporary credentials):');
  for (const account of accounts) console.info(`${account.role}: ${account.email} / ${account.password}`);
}
main().catch((error: unknown) => { console.error(error); process.exitCode = 1; }).finally(() => prisma.$disconnect());
