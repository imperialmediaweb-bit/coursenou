import { Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import { AuthRequest } from '../middleware/auth';
import { AppError } from '../utils/AppError';
import { z } from 'zod';
import prisma from '../utils/prisma';
import { sanitizeUser } from '../utils/sanitizeUser';
import { issueTokens, invalidateSessions } from '../utils/tokens';
import { refreshCookieOptions } from '../utils/authCookie';
import { findUserByEmail } from '../utils/findUserByEmail';

export const getProfile = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    res.json(req.user);
  } catch (error) {
    next(error);
  }
};

export const updateProfile = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    // The email was stored exactly as typed — no format check, no
    // normalisation — so an account could be moved to an address that could
    // never receive its own password reset.
    const { name, email } = z
      .object({
        name: z.string().trim().min(1, 'Name cannot be empty').max(100, 'Name is too long').optional(),
        email: z
          .string()
          .trim()
          .toLowerCase()
          .email('Please enter a valid email address')
          .max(254)
          .optional(),
      })
      .parse(req.body);

    if (!name && !email) {
      throw new AppError('Please provide name or email to update', 400);
    }

    const user = await prisma.user.findUnique({ where: { id: req.user!._id as string } });
    if (!user) {
      throw new AppError('User not found', 404);
    }

    if (email && email !== user.email) {
      const existing = await findUserByEmail(email);
      if (existing && existing.id !== user.id) {
        throw new AppError('Email is already in use', 400);
      }
    }

    const updated = await prisma.user.update({
      where: { id: req.user!._id as string },
      data: {
        ...(name ? { name } : {}),
        ...(email ? { email } : {}),
      },
    });

    res.json(sanitizeUser(updated));
  } catch (error) {
    next(error);
  }
};

export const changePassword = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      throw new AppError('Current password and new password are required', 400);
    }

    if (typeof newPassword !== 'string' || newPassword.length > 72) {
      throw new AppError('Password must be at most 72 characters', 400);
    }

    if (newPassword.length < 8) {
      throw new AppError('New password must be at least 8 characters', 400);
    }

    const user = await prisma.user.findUnique({ where: { id: req.user!._id as string } });
    if (!user) {
      throw new AppError('User not found', 404);
    }

    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      throw new AppError('Current password is incorrect', 400);
    }

    const hashedPassword = await bcrypt.hash(newPassword, 12);
    await prisma.user.update({
      where: { id: req.user!._id as string },
      data: { password: hashedPassword },
    });

    // Other devices are signed out; this one is handed a fresh pair so the
    // person who just changed their password is not thrown out with them.
    const version = await invalidateSessions(String(req.user!._id));
    const { accessToken, refreshToken } = issueTokens(String(req.user!._id), version);
    res.cookie('refreshToken', refreshToken, refreshCookieOptions());

    res.json({ message: 'Password changed successfully', accessToken });
  } catch (error) {
    next(error);
  }
};

export const switchAiProvider = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { provider } = req.body;

    if (!provider || !['gemini', 'openai'].includes(provider)) {
      throw new AppError('Invalid AI provider. Must be gemini or openai', 400);
    }

    const updated = await prisma.user.update({
      where: { id: req.user!._id as string },
      data: { aiProvider: provider },
    });

    const { password: _, ...userWithoutPassword } = updated;
    res.json(userWithoutPassword);
  } catch (error) {
    next(error);
  }
};

export const deleteAccount = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const userId = req.user!._id as string;

    await Promise.all([
      prisma.course.deleteMany({ where: { userId } }),
      prisma.quiz.deleteMany({ where: { userId } }),
      prisma.note.deleteMany({ where: { userId } }),
      prisma.certificate.deleteMany({ where: { userId } }),
      prisma.invoice.deleteMany({ where: { userId } }),
      prisma.subscription.deleteMany({ where: { userId } }),
    ]);
    await prisma.user.delete({ where: { id: userId } });

    res.clearCookie('refreshToken');
    res.json({ message: 'Account deleted successfully' });
  } catch (error) {
    next(error);
  }
};
