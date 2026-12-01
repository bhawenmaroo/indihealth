import 'dotenv/config';
import { randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { PrismaClient, Role } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  if (process.env.NODE_ENV !== 'development') {
    throw new Error('This utility is available only when NODE_ENV=development.');
  }

  const email = process.argv[2]?.trim().toLowerCase();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('Usage: pnpm reset:patient-password <patient-email>');
  }

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) throw new Error('No account exists for that email address.');
  if (user.role !== Role.PATIENT) throw new Error('Refusing to reset a non-patient account.');
  if (!user.isActive) throw new Error('This account is inactive. Reactivate it through the admin workflow first.');

  const temporaryPassword = randomBytes(18).toString('base64url');
  const passwordHash = await bcrypt.hash(temporaryPassword, 12);
  await prisma.user.update({ where: { id: user.id }, data: { passwordHash } });

  console.log('Patient password reset successfully.');
  console.log('Account:', user.email);
  console.log('Temporary password (shown once):', temporaryPassword);
  console.log('Sign in and change this password as soon as password-change functionality is available.');
}

main()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : 'Password reset failed.');
    process.exitCode = 1;
  })
  .finally(async () => prisma.$disconnect());
