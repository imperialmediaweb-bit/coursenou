import prisma from './prisma';

/**
 * Drops an account to the free plan once its subscription has run out.
 *
 * Called by the auth middleware and by sign-in, which does not pass through
 * the middleware, so the plan a user is shown always matches the plan the
 * server enforces. Mutates and returns the user so callers can use it inline.
 */
export async function applyPlanExpiry<T extends { id: string; plan: string; planExpiresAt: Date | null }>(
  user: T
): Promise<T> {
  if (user.plan === 'free' || !user.planExpiresAt) return user;
  if (new Date(user.planExpiresAt) >= new Date()) return user;

  await prisma.user.update({
    where: { id: user.id },
    data: { plan: 'free', planExpiresAt: null },
  });

  (user as { plan: string }).plan = 'free';
  (user as { planExpiresAt: Date | null }).planExpiresAt = null;
  return user;
}
