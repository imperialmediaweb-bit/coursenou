import jwt from 'jsonwebtoken';
import prisma from './prisma';

export interface TokenPayload {
  userId: string;
  /** The user's tokenVersion when this token was issued. */
  tv?: number;
}

/**
 * Issues an access and a refresh token stamped with the user's current
 * tokenVersion.
 *
 * The version is what lets invalidateSessions() revoke every token at once.
 * A per-token comparison would break when several requests refresh at the
 * same moment; a shared version does not.
 */
export function issueTokens(userId: string, tokenVersion: number): {
  accessToken: string;
  refreshToken: string;
} {
  const payload: TokenPayload = { userId, tv: tokenVersion };
  return {
    accessToken: jwt.sign(payload, process.env.JWT_SECRET!, {
      expiresIn: (process.env.JWT_EXPIRES_IN || '15m') as jwt.SignOptions['expiresIn'],
    }),
    refreshToken: jwt.sign(payload, process.env.JWT_REFRESH_SECRET!, {
      expiresIn: (process.env.JWT_REFRESH_EXPIRES_IN || '7d') as jwt.SignOptions['expiresIn'],
    }),
  };
}

/**
 * Whether a token is still current for this user.
 *
 * A token without a version reads as 0, the starting version of every
 * account.
 */
export function isCurrentToken(decoded: TokenPayload, user: { tokenVersion: number }): boolean {
  return (decoded.tv ?? 0) === user.tokenVersion;
}

/**
 * Ends every session this user has, on every device. Returns the new version
 * so the caller can issue a fresh pair when it means to keep one session alive.
 */
export async function invalidateSessions(userId: string): Promise<number> {
  const updated = await prisma.user.update({
    where: { id: userId },
    data: { tokenVersion: { increment: 1 }, refreshToken: null },
    select: { tokenVersion: true },
  });
  return updated.tokenVersion;
}
