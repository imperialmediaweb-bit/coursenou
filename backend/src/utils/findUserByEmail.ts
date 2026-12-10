import type { User } from '@prisma/client';
import prisma from './prisma';

/**
 * Looks an account up by email address, ignoring case.
 *
 * New addresses are stored in lower case; older rows may not be, so the
 * lookup ignores case either way. One mailbox, one account.
 */
export function findUserByEmail(email: string): Promise<User | null> {
  return prisma.user.findFirst({
    where: { email: { equals: email.trim(), mode: 'insensitive' } },
  });
}
