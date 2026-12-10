import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middleware/auth';
import { AppError } from '../utils/AppError';
import { assertWithinBudget } from '../utils/aiBudget';
import { z } from 'zod';
import prisma from '../utils/prisma';
import { aiService } from '../services/aiService';
import { getDemoCourse } from '../utils/demoStore';
import { getAiProvider } from '../services/settingsService';
import { courseTopics } from '../types/course';

export const chat = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    // Every route that calls a model is subject to the AI budget ceilings.
    await assertWithinBudget(String(req.user!._id));
    const user = req.user!;
    // Bounded: the message is sent to a paid model, and the body parser
    // otherwise accepts up to ten megabytes.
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
    for (const topic of courseTopics(course.topics)) {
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
