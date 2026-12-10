import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middleware/auth';
import { AppError } from '../utils/AppError';
import { assertWithinBudget } from '../utils/aiBudget';
import { z } from 'zod';
import prisma from '../utils/prisma';
import { aiService } from '../services/aiService';
import { getDemoCourse } from '../utils/demoStore';
import { getAiProvider } from '../services/settingsService';

export const chat = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    // Every route that calls a model is subject to the same ceilings as course
    // generation. Only generation checked them, so once the month's budget was
    // spent the tutor, quizzes, flashcards and summaries kept spending.
    await assertWithinBudget(String(req.user!._id));
    const user = req.user!;
    // Bounded because it goes straight to a paid model. The body parser takes
    // ten megabytes, so without this one request could cost as much as a
    // thousand ordinary questions.
    const { message } = z
      .object({
        message: z
          .string({ required_error: 'Message is required' })
          .trim()
          .min(1, 'Message is required')
          .max(2000, 'Please keep your question under 2,000 characters'),
      })
      .parse(req.body);

    if (String(user._id) === 'demo-user-id-001' || req.params.courseId?.startsWith('demo-')) {
      const demoCourse = getDemoCourse(req.params.courseId);
      let context = '';
      if (demoCourse) {
        for (const topic of demoCourse.topics) {
          context += `Topic: ${topic.title}\n`;
          for (const subtopic of topic.subtopics) {
            context += `  ${subtopic.title}: ${subtopic.content}\n`;
          }
        }
        context = context.substring(0, 6000);
      } else {
        context = 'This is a demo course. Provide helpful responses about general learning topics.';
      }
      const response = await aiService.chatResponse(await getAiProvider(), message.trim(), context, { userId: String(user._id), courseId: req.params.courseId, operation: 'chat' });
      user.aiCreditsUsed += 1;
      if (String(user._id || user.id) !== 'demo-user-id-001') {
        await prisma.user.update({ where: { id: String(user._id) }, data: { aiCreditsUsed: user.aiCreditsUsed } });
      }
      res.status(200).json({ success: true, data: { response } });
      return;
    }

    const course = await prisma.course.findUnique({ where: { id: req.params.courseId } });
    if (!course) {
      throw new AppError('Course not found', 404);
    }

    if (course.userId !== user._id) {
      throw new AppError('Not authorized to access this course', 403);
    }

    // Build context string from course topics/subtopics content
    let context = '';
    for (const topic of course.topics as any[]) {
      context += `Topic: ${topic.title}\n`;
      for (const subtopic of topic.subtopics) {
        context += `  ${subtopic.title}: ${subtopic.content}\n`;
      }
    }
    context = context.substring(0, 6000);

    const response = await aiService.chatResponse(await getAiProvider(), message.trim(), context, { userId: String(user._id), courseId: req.params.courseId, operation: 'chat' });

    user.aiCreditsUsed += 1;
    if (String(user._id || user.id) !== 'demo-user-id-001') {
      await prisma.user.update({ where: { id: String(user._id) }, data: { aiCreditsUsed: user.aiCreditsUsed } });
    }

    res.status(200).json({ success: true, data: { response } });
  } catch (error) {
    next(error);
  }
};
