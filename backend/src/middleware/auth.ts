import type { User } from '@prisma/client';
import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { AppError } from '../utils/AppError';
import { applyPlanExpiry } from '../utils/planExpiry';
import { isCurrentToken, TokenPayload } from '../utils/tokens';
import prisma from '../utils/prisma';
import { DEMO_USER_ID, isDemoUser } from '../utils/demo';

/**
 * The signed-in user, as handlers see it. `_id` mirrors `id` so the demo
 * account — which has no database row — and real accounts are read the same way.
 */
export type RequestUser = User & { _id: string };

export interface AuthRequest extends Request {
  user?: RequestUser;
}

export const authMiddleware = async (
  req: AuthRequest,
  _res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AppError('Authentication required', 401);
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as TokenPayload;

    // Demo user bypass — works without database
    if (isDemoUser(decoded.userId)) {
      req.user = {
        _id: DEMO_USER_ID,
        id: DEMO_USER_ID,
        name: 'Demo User',
        email: 'demo@coursbit.com',
        role: 'user',
        plan: 'monthly',
        planExpiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
        aiProvider: process.env.OPENAI_API_KEY ? 'openai' : process.env.GEMINI_API_KEY ? 'gemini' : process.env.CLAUDE_API_KEY ? 'claude' : 'openai',
        aiCreditsUsed: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as any;
      next();
      return;
    }

    const user = await prisma.user.findUnique({ where: { id: decoded.userId } });
    if (!user) {
      throw new AppError('User not found', 401);
    }

    // The user is loaded on every request anyway, so checking the version here
    // costs nothing and means signing out takes effect at once, rather than
    // when the current access token happens to expire.
    if (!isCurrentToken(decoded, user)) {
      throw new AppError('Session expired, please log in again', 401);
    }

    await applyPlanExpiry(user);

    // Alias _id to id so all controllers work identically for real and demo users
    req.user = { ...user, _id: user.id };
    next();
  } catch (error) {
    if (error instanceof AppError) {
      next(error);
    } else if (error instanceof jwt.JsonWebTokenError) {
      next(new AppError('Invalid token', 401));
    } else if (error instanceof jwt.TokenExpiredError) {
      next(new AppError('Token expired', 401));
    } else {
      next(new AppError('Authentication failed', 401));
    }
  }
};

/**
 * Attaches the user when a valid token is present, and simply carries on when
 * it is not.
 *
 * File downloads open in a new tab and so arrive with no Authorization header.
 * They authorise with a signed token in the query string instead, but a
 * same-session request should still be recognised — this lets the handler see
 * whichever of the two it gets, and decide for itself.
 */
export const optionalAuth = async (
  req: AuthRequest,
  _res: Response,
  next: NextFunction
): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next();
  }

  try {
    const decoded = jwt.verify(authHeader.substring(7), process.env.JWT_SECRET!) as TokenPayload;
    const user = await prisma.user.findUnique({ where: { id: decoded.userId } });
    if (user && isCurrentToken(decoded, user)) {
      req.user = { ...user, _id: user.id };
    }
  } catch {
    // An unusable token is treated as no token; the handler decides.
  }

  next();
};

export const adminMiddleware = async (
  req: AuthRequest,
  _res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      throw new AppError('Authentication required', 401);
    }

    // Always check role from DB, not from token
    const id = req.user._id;
    const user = await prisma.user.findUnique({ where: { id }, select: { role: true } });
    if (!user || user.role !== 'admin') {
      throw new AppError('Admin access required', 403);
    }

    next();
  } catch (error) {
    next(error);
  }
};

export const planMiddleware = (requiredPlan: 'monthly' | 'yearly') => {
  return async (req: AuthRequest, _res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) {
        throw new AppError('Authentication required', 401);
      }

      // Check plan from DB
      const id = req.user._id;
      const user = await prisma.user.findUnique({ where: { id }, select: { plan: true, planExpiresAt: true } });
      if (!user) {
        throw new AppError('User not found', 404);
      }

      // Auto-expire
      let currentPlan = user.plan;
      if (currentPlan !== 'free' && user.planExpiresAt && new Date(user.planExpiresAt) < new Date()) {
        await prisma.user.update({
          where: { id },
          data: { plan: 'free', planExpiresAt: null },
        });
        currentPlan = 'free';
      }

      const planHierarchy: Record<string, number> = { free: 0, monthly: 1, yearly: 2 };
      if (planHierarchy[currentPlan] < planHierarchy[requiredPlan]) {
        throw new AppError(
          `This feature requires a ${requiredPlan} plan. Please upgrade.`,
          403
        );
      }

      next();
    } catch (error) {
      next(error);
    }
  };
};
