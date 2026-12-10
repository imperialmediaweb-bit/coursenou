/**
 * Strips the fields that must never leave the server: the password hash, the
 * refresh token (which is meant to exist only in an httpOnly cookie) and the
 * reset token. Used everywhere a user is returned, so the list stays in one
 * place.
 */

const SENSITIVE = [
  'password',
  'refreshToken',
  'resetPasswordToken',
  'resetPasswordExpires',
] as const;

type Sanitized<T> = Omit<T, (typeof SENSITIVE)[number]>;

export function sanitizeUser<T extends object>(user: T): Sanitized<T> {
  const safe = { ...user } as Record<string, unknown>;
  for (const field of SENSITIVE) {
    delete safe[field];
  }
  return safe as Sanitized<T>;
}

/** The same, for a list of users. */
export function sanitizeUsers<T extends object>(users: T[]): Sanitized<T>[] {
  return users.map(sanitizeUser);
}
