import { Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { z } from 'zod';
import prisma from '../utils/prisma';
import { AuthRequest } from '../middleware/auth';
import { AppError } from '../utils/AppError';
import { emailService } from '../services/emailService';
import { notificationService } from '../services/notificationService';
import { sanitizeUser } from '../utils/sanitizeUser';
import { applyPlanExpiry } from '../utils/planExpiry';
import { refreshCookieOptions } from '../utils/authCookie';
import { findUserByEmail } from '../utils/findUserByEmail';
import { issueTokens, isCurrentToken, invalidateSessions, TokenPayload } from '../utils/tokens';

const hashResetToken = (token: string): string =>
  crypto.createHash('sha256').update(token).digest('hex');

const registerSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(100, 'Name is too long'),
  email: z.string().trim().toLowerCase().email('Invalid email address').max(254),
  // bcrypt reads only the first 72 bytes, so anything past that adds nothing
  // but the false impression that it does.
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(72, 'Password must be at most 72 characters'),
});

export const register = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { name, email, password } = registerSchema.parse(req.body);

    const existingUser = await findUserByEmail(email);
    if (existingUser) {
      throw new AppError('Email already in use', 400);
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const newUser = await prisma.user.create({
      data: {
        name,
        email,
        password: hashedPassword,
      },
    });

    // Neither the welcome email nor the in-app notification may block signup
    emailService.sendWelcome(email, name).catch(() => {});
    notificationService.welcome(newUser.id, name).catch(() => {});

    // Issue tokens immediately so the user is logged in after signup
    const { accessToken, refreshToken } = issueTokens(newUser.id, newUser.tokenVersion);

    await prisma.user.update({
      where: { id: newUser.id },
      data: { refreshToken },
    });

    res.cookie('refreshToken', refreshToken, refreshCookieOptions());

    res.status(201).json({ accessToken, user: sanitizeUser(newUser as any) });
  } catch (error) {
    next(error);
  }
};

export const login = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      throw new AppError('Email and password are required', 400);
    }

    // Demo account bypass — works without database
    if (email === 'demo@coursbit.com' && password === 'demo123456') {
      const demoUser = {
        _id: 'demo-user-id-001',
        id: 'demo-user-id-001',
        name: 'Demo User',
        email: 'demo@coursbit.com',
        role: 'user' as const,
        plan: 'monthly' as const,
        planExpiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
        aiProvider: 'gemini' as const,
        aiCreditsUsed: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const accessToken = jwt.sign(
        { userId: demoUser._id },
        process.env.JWT_SECRET!,
        { expiresIn: '24h' as any }
      );

      const refreshToken = jwt.sign(
        { userId: demoUser._id },
        process.env.JWT_REFRESH_SECRET!,
        { expiresIn: '30d' as any }
      );

      res.cookie('refreshToken', refreshToken, refreshCookieOptions({ maxAge: 30 * 24 * 60 * 60 * 1000 }));

      res.json({ accessToken, user: demoUser });
      return;
    }

    let user;
    try {
      user = await findUserByEmail(email);
    } catch {
      throw new AppError('Database not available. Use demo account: demo@coursbit.com', 503);
    }
    if (!user) {
      throw new AppError('Invalid email or password', 401);
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      throw new AppError('Invalid email or password', 401);
    }

    // Signing in is not an authenticated request, so the middleware that
    // expires a lapsed plan never ran here — and the response said "Monthly"
    // while every paid feature was refused.
    await applyPlanExpiry(user);

    const { accessToken, refreshToken } = issueTokens(user.id, user.tokenVersion);

    await prisma.user.update({
      where: { id: user.id },
      data: { refreshToken },
    });

    res.cookie('refreshToken', refreshToken, refreshCookieOptions());

    res.json({ accessToken, user: sanitizeUser(user as any) });
  } catch (error) {
    next(error);
  }
};

export const logout = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    // This used to clear a stored field that the refresh handler never read,
    // so the refresh token kept working after sign-out — a copy taken from
    // the cookie jar stayed valid for its full lifetime. Bumping the version
    // ends it, and every other session this account has.
    const userId = String(req.user!._id);
    if (userId !== 'demo-user-id-001') {
      await invalidateSessions(userId);
    }

    res.clearCookie('refreshToken', refreshCookieOptions());

    res.json({ message: 'Logged out successfully' });
  } catch (error) {
    next(error);
  }
};

export const refresh = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { refreshToken } = req.cookies;

    if (!refreshToken) {
      throw new AppError('Refresh token not found', 401);
    }

    const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET!) as TokenPayload;

    // Demo user refresh bypass
    if (decoded.userId === 'demo-user-id-001') {
      const newAccessToken = jwt.sign({ userId: 'demo-user-id-001' }, process.env.JWT_SECRET!, { expiresIn: '24h' as any });
      res.json({ accessToken: newAccessToken });
      return;
    }

    const user = await prisma.user.findUnique({ where: { id: decoded.userId } });
    if (!user) {
      throw new AppError('User not found', 401);
    }

    // Not compared with the single stored token: the dashboard fires several
    // calls at once, each can trigger a refresh, and exact matching would void
    // every refresh after the first. The version is shared by all of them, so
    // concurrent refreshes agree — and signing out still ends them all.
    if (!isCurrentToken(decoded, user)) {
      throw new AppError('Session expired, please log in again', 401);
    }

    const { accessToken: newAccessToken, refreshToken: newRefreshToken } = issueTokens(
      user.id,
      user.tokenVersion
    );

    await prisma.user.update({
      where: { id: user.id },
      data: { refreshToken: newRefreshToken },
    });

    res.cookie('refreshToken', newRefreshToken, refreshCookieOptions());

    res.json({ accessToken: newAccessToken });
  } catch (error) {
    // Expired/invalid refresh tokens are a normal auth failure (401),
    // not a server error — otherwise the client sees a 500 and can't
    // distinguish "please log in again" from "server is broken".
    if (error instanceof jwt.JsonWebTokenError || error instanceof jwt.TokenExpiredError) {
      next(new AppError('Session expired, please log in again', 401));
      return;
    }
    next(error);
  }
};

export const forgotPassword = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { email } = req.body;

    if (!email) {
      throw new AppError('Email is required', 400);
    }

    const user = await findUserByEmail(email);
    if (!user) {
      // Return success even if user not found to prevent email enumeration
      res.json({ message: 'If an account with that email exists, a reset link has been sent' });
      return;
    }

    const resetToken = crypto.randomBytes(32).toString('hex');

    await prisma.user.update({
      where: { id: user.id },
      data: {
        // Only the hash is stored. The token itself goes out in the email and
        // nowhere else, so a copy of the database — a leaked backup, a
        // curious administrator — cannot be used to take over an account
        // that happens to have a reset in progress.
        resetPasswordToken: hashResetToken(resetToken),
        resetPasswordExpires: new Date(Date.now() + 60 * 60 * 1000), // 1 hour
      },
    });

    await emailService.sendForgotPassword(user.email, user.name, resetToken);

    res.json({ message: 'If an account with that email exists, a reset link has been sent' });
  } catch (error) {
    next(error);
  }
};

export const resetPassword = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    // The route declares the token as a path parameter and the app sends it
    // there. Reading it only from the body meant every reset came back
    // "Token and new password are required" — password recovery could not
    // succeed for anybody. The body is still accepted so an older client, or
    // anyone holding a link from before, keeps working.
    const token = req.params.token || req.body.token;
    const { password } = req.body;

    if (!token || !password) {
      throw new AppError('Token and new password are required', 400);
    }

    // Registration demands eight characters; a reset used to accept one.
    if (typeof password !== 'string' || password.length < 8) {
      throw new AppError('Password must be at least 8 characters', 400);
    }
    if (password.length > 72) {
      throw new AppError('Password must be at most 72 characters', 400);
    }

    const user = await prisma.user.findFirst({
      where: {
        resetPasswordToken: hashResetToken(token),
        resetPasswordExpires: { gt: new Date() },
      },
    });

    if (!user) {
      throw new AppError('Invalid or expired reset token', 400);
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    await prisma.user.update({
      where: { id: user.id },
      data: {
        password: hashedPassword,
        resetPasswordToken: null,
        resetPasswordExpires: null,
      },
    });

    // A reset is what someone does when they think the account is
    // compromised. Every session — including whoever caused the reset to be
    // needed — has to end with it.
    await invalidateSessions(user.id);

    res.json({ message: 'Password reset successfully' });
  } catch (error) {
    next(error);
  }
};

export const me = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      throw new AppError('Authentication required', 401);
    }

    // req.user comes straight from the database row, so it still carries the
    // password hash and refresh token until this strips them.
    res.json({ user: sanitizeUser(req.user as any) });
  } catch (error) {
    next(error);
  }
};
