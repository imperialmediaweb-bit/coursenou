import type { User } from '@prisma/client';
import prisma from './prisma';

/**
 * Looks an account up by email address, ignoring case.
 *
 * Addresses were stored and compared exactly as typed, so someone who signed
 * up as Ion@Gmail.com could not sign in as ion@gmail.com, and the same mailbox
 * could hold two accounts. New addresses are now stored in lower case, but
 * existing rows were not rewritten — this lookup finds them either way.
 */
export function findUserByEmail(email: string): Promise<User | null> {
  return prisma.user.findFirst({
    where: { email: { equals: email.trim(), mode: 'insensitive' } },
  });
}

export const normaliseEmail = (email: string): string => email.trim().toLowerCase();
