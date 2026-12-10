import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middleware/auth';
import { AppError } from '../utils/AppError';
import { z } from 'zod';
import prisma from '../utils/prisma';
import { requireOwnedCourse } from '../utils/courseAccess';
import { isDemoUser, isDemoCourseId } from '../utils/demo';

export const getNotes = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (isDemoUser(req.user!._id) || isDemoCourseId(req.params.courseId)) {
      res.status(200).json({ success: true, data: { content: '' } });
      return;
    }

    await requireOwnedCourse(req.params.courseId, String(req.user!._id));

    const note = await prisma.note.findFirst({
      where: {
        courseId: req.params.courseId,
        userId: req.user!._id as string,
      },
    });

    res.status(200).json({ success: true, data: note || { content: '' } });
  } catch (error) {
    next(error);
  }
};

export const saveNotes = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (isDemoUser(req.user!._id) || isDemoCourseId(req.params.courseId)) {
      res.status(200).json({ success: true, data: { content: req.body.content || '' } });
      return;
    }

    const { content } = req.body;
    z.string({ invalid_type_error: 'Content must be a string' })
      .max(50000, 'Notes are limited to 50,000 characters')
      .parse(content);

    await requireOwnedCourse(req.params.courseId, String(req.user!._id));

    const note = await prisma.note.upsert({
      where: {
        userId_courseId: { userId: req.user!._id as string, courseId: req.params.courseId },
      },
      create: {
        userId: req.user!._id as string,
        courseId: req.params.courseId,
        content,
      },
      update: {
        content,
      },
    });

    res.status(200).json({ success: true, data: note });
  } catch (error) {
    next(error);
  }
};
