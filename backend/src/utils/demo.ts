/**
 * The demo account signs in without a database row and keeps its courses in
 * memory (see demoStore). These are the only places that know its id.
 */
export const DEMO_USER_ID = 'demo-user-id-001';

export const isDemoUser = (userId: unknown): boolean => String(userId) === DEMO_USER_ID;

/** Demo courses carry ids with this prefix and live in the in-memory store. */
export const isDemoCourseId = (courseId: unknown): boolean =>
  typeof courseId === 'string' && courseId.startsWith('demo-');
