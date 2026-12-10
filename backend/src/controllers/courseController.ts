import { Response, NextFunction } from 'express';
import { z } from 'zod';
import { v4 as uuidv4 } from 'uuid';
import { AuthRequest } from '../middleware/auth';
import { AppError } from '../utils/AppError';
import { storeDemoCourse, getDemoCourse, getAllDemoCourses, deleteDemoCourse } from '../utils/demoStore';
import prisma from '../utils/prisma';
import { aiService } from '../services/aiService';
import { imageService } from '../services/imageService';
import { exportService } from '../services/exportService';
import { buildCourseDocument } from '../services/courseDocument';
import { emailService } from '../services/emailService';
import { notificationService } from '../services/notificationService';
import { PLAN_LIMITS, isSupportedLanguage, canonicalLanguage } from '../utils/planLimits';
import { getAiProvider } from '../services/settingsService';
import { assertWithinBudget } from '../utils/aiBudget';
import { createDownloadToken, verifyDownloadToken } from '../utils/downloadToken';
import { requireOwnedCourse } from '../utils/courseAccess';

const generateTopicsSchema = z.object({
  title: z.string().min(1, 'Title is required').max(200),
  language: z
    .string()
    .min(1, 'Language is required')
    .refine(isSupportedLanguage, { message: 'That language is not supported' })
    .transform(canonicalLanguage),
  numTopics: z.number().int().min(1).max(20),
  type: z.string().optional(),
}).passthrough();

const generateCourseSchema = z.object({
  title: z.string().min(1, 'Title is required').max(200),
  language: z
    .string()
    .min(1, 'Language is required')
    .refine(isSupportedLanguage, { message: 'That language is not supported' })
    .transform(canonicalLanguage),
  type: z.enum(['image', 'video']),
  // Bounded at the paid plan's ceiling. Unbounded, a request could carry
  // thousands of topics, each one a separate paid generation — and the
  // validator itself can exhaust memory on an oversized array.
  topics: z.array(
    z.object({
      title: z.string().max(300),
      subtopics: z.array(z.string().max(300)).max(20, 'A topic can have at most 20 lessons'),
    })
  )
    .min(1, 'At least one topic is required')
    .max(20, 'A course can have at most 20 topics'),
});

export const generateTopics = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const parsed = generateTopicsSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError(parsed.error.errors[0].message, 400);
    }

    const { title, language, numTopics } = parsed.data;
    const user = req.user!;
    const limits = PLAN_LIMITS[user.plan as keyof typeof PLAN_LIMITS];

    if (numTopics > limits.maxTopics) {
      throw new AppError(
        `Your ${user.plan} plan allows a maximum of ${limits.maxTopics} topics. Please upgrade for more.`,
        403
      );
    }

    await assertWithinBudget(String(user._id || user.id));

    const topics = await aiService.generateTopics(
      await getAiProvider(),
      title,
      language,
      numTopics,
      { userId: String(user._id || user.id), operation: 'topics' }
    );

    if (String(user._id || user.id) !== 'demo-user-id-001') {
      try {
        await prisma.user.update({
          where: { id: String(user._id || user.id) },
          data: { aiCreditsUsed: { increment: 1 } },
        });
      } catch {
        // A counter, not a gate: the topics have already been generated and
        // the caller is waiting for them. Failing the request over a statistic
        // would be the wrong trade.
      }
    }

    res.status(200).json({ success: true, data: topics });
  } catch (error) {
    next(error);
  }
};

export const generateCourse = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const parsed = generateCourseSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError(parsed.error.errors[0].message, 400);
    }

    const { title, language, type, topics } = parsed.data;
    const user = req.user!;
    const limits = PLAN_LIMITS[user.plan as keyof typeof PLAN_LIMITS];

    // The topic limit used to be checked only when suggesting topics, so a
    // free account could skip that step and post twenty topics straight to
    // generation — four times its plan, each topic a paid model call.
    if (topics.length > limits.maxTopics) {
      throw new AppError(
        `Your ${user.plan} plan allows a maximum of ${limits.maxTopics} topics. Please upgrade for more.`,
        403
      );
    }

    if (type === 'video' && !limits.allowVideo) {
      throw new AppError(
        'Video courses are not available on the free plan. Please upgrade.',
        403
      );
    }

    if (limits.maxCourses !== Infinity && String(user._id || user.id) !== 'demo-user-id-001') {
      const courseCount = await prisma.course.count({ where: { userId: String(user._id || user.id) } });
      if (courseCount >= limits.maxCourses) {
        throw new AppError(
          `Your ${user.plan} plan allows a maximum of ${limits.maxCourses} courses. Please upgrade for more.`,
          403
        );
      }
    }

    await assertWithinBudget(String(user._id || user.id));

    let courseContent;
    try {
      courseContent = await aiService.generateCourse(
        await getAiProvider(),
        topics,
        type,
        language,
        title,
        { userId: String(user._id || user.id), operation: 'lesson' }
      );
    } catch (aiError: any) {
      console.error('Course generation failed:', aiError.message);
      throw new AppError('Failed to generate course content. Please try again.', 500);
    }

    // Fetch images for each subtopic — include course title for relevance
    const topicsWithImages = await Promise.all(
      courseContent.map(async (topic) => ({
        title: topic.title,
        subtopics: await Promise.all(
          topic.subtopics.map(async (subtopic) => {
            let imageUrl = null;
            try {
              imageUrl = await imageService.searchImage(subtopic.imageSearchTerm || subtopic.title);
            } catch {
              // Image fetch failed, continue without image
            }
            return {
              title: subtopic.title,
              content: subtopic.content,
              imageUrl,
              videoUrl: null,
            };
          })
        ),
      }))
    );

    // Demo user — return course object without saving to DB
    if (String(user._id || user.id) === 'demo-user-id-001') {
      const demoCourse = {
        _id: 'demo-course-' + Date.now(),
        userId: String(user._id || user.id),
        title,
        language,
        type,
        topics: topicsWithImages,
        shareToken: uuidv4(),
        isCompleted: false,
        completedAt: null,
        audioUrl: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      storeDemoCourse(demoCourse);
      res.status(201).json({ success: true, data: demoCourse });
      return;
    }

    // The count above is a fast early refusal, not the guarantee: several
    // requests in flight at once all read the same count, all pass, and a
    // ten-course plan ended up with fifteen. The real check happens here,
    // in the same transaction as the insert, under a per-user advisory lock
    // so concurrent requests for one account queue instead of overtaking.
    const userId = String(user._id || user.id);
    const course = await prisma.$transaction(async (tx) => {
      if (limits.maxCourses !== Infinity) {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${userId}))`;
        const owned = await tx.course.count({ where: { userId } });
        if (owned >= limits.maxCourses) {
          throw new AppError(
            `Your ${user.plan} plan allows a maximum of ${limits.maxCourses} courses. Please upgrade for more.`,
            403
          );
        }
      }
      return tx.course.create({
        data: {
          userId,
          title,
          language,
          type,
          topics: JSON.parse(JSON.stringify(topicsWithImages)),
          shareToken: uuidv4(),
        },
      });
    });

    notificationService
      .courseCreated(
        String(user._id || user.id),
        course.id,
        title,
        topicsWithImages.reduce((sum, topic) => sum + topic.subtopics.length, 0)
      )
      .catch(() => {});

    res.status(201).json({ success: true, data: course });
  } catch (error) {
    next(error);
  }
};

export const getCourses = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    // Demo user — return from memory store
    if (String(req.user!._id) === 'demo-user-id-001') {
      const demoCourses = getAllDemoCourses('demo-user-id-001');
      res.status(200).json({ success: true, data: demoCourses });
      return;
    }
    const courses = await prisma.course.findMany({
      where: { userId: req.user!._id },
      orderBy: { createdAt: 'desc' },
    });
    res.status(200).json({ success: true, data: courses });
  } catch (error) {
    next(error);
  }
};

export const getCourseById = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    // Check demo store first
    const demoCourse = getDemoCourse(req.params.id);
    if (demoCourse) {
      res.status(200).json({ success: true, data: demoCourse });
      return;
    }

    const course = await prisma.course.findUnique({ where: { id: req.params.id } });
    if (!course) {
      throw new AppError('Course not found', 404);
    }

    if (course.userId !== req.user!._id.toString()) {
      throw new AppError('Not authorized to access this course', 403);
    }

    res.status(200).json({ success: true, data: course });
  } catch (error) {
    next(error);
  }
};

export const deleteCourse = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const courseId = req.params.id;

    // Demo course — delete from memory store
    if (courseId.startsWith('demo-')) {
      deleteDemoCourse(courseId);
      res.status(200).json({ success: true, message: 'Course deleted successfully' });
      return;
    }

    const course = await prisma.course.findUnique({ where: { id: courseId } });
    if (!course) {
      throw new AppError('Course not found', 404);
    }

    if (course.userId !== String(req.user!._id || (req.user as any).id)) {
      throw new AppError('Not authorized to delete this course', 403);
    }

    await prisma.quiz.deleteMany({ where: { courseId: course.id } });
    await prisma.note.deleteMany({ where: { courseId: course.id } });
    await prisma.course.delete({ where: { id: course.id } });

    res.status(200).json({ success: true, message: 'Course deleted successfully' });
  } catch (error) {
    next(error);
  }
};

/**
 * Issues a new share link for a course, retiring the old one.
 *
 * Sharing was one-way: the token was minted with the course and never changed,
 * so a link sent to the wrong person worked for ever and the only way to take
 * it back was to delete the course. "Share" is not a feature until "stop
 * sharing" exists.
 */
export const resetShareLink = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const course = await prisma.course.findUnique({ where: { id: req.params.id } });
    if (!course) {
      throw new AppError('Course not found', 404);
    }
    if (course.userId !== req.user!._id.toString()) {
      throw new AppError('Not authorized to change this course', 403);
    }

    const updated = await prisma.course.update({
      where: { id: course.id },
      data: { shareToken: uuidv4() },
    });

    res.status(200).json({ success: true, data: { shareToken: updated.shareToken } });
  } catch (error) {
    next(error);
  }
};

export const completeCourse = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const course = await prisma.course.findUnique({ where: { id: req.params.id } });
    if (!course) {
      throw new AppError('Course not found', 404);
    }

    if (course.userId !== req.user!._id.toString()) {
      throw new AppError('Not authorized to complete this course', 403);
    }

    const user = req.user!;

    // A certificate that can be claimed without opening the course is a picture,
    // not a credential — and somebody will put it on a CV. The recorded progress
    // has to say the material was actually read.
    const progress = await prisma.courseProgress.findUnique({
      where: { userId_courseId: { userId: String(user._id || user.id), courseId: course.id } },
    });
    const COMPLETION_THRESHOLD = 90;
    if (!course.isCompleted && (progress?.percentage ?? 0) < COMPLETION_THRESHOLD) {
      throw new AppError(
        `Finish the course before claiming the certificate — you are at ${Math.round(progress?.percentage ?? 0)}%.`,
        403
      );
    }

    // Completing twice must not mint a second certificate. Providers of far more
    // careful systems than this one have shipped exactly that bug.
    const existing = await prisma.certificate.findFirst({
      where: { userId: String(user._id || user.id), courseId: course.id },
    });
    if (existing) {
      res.status(200).json({ success: true, data: { course, certificate: existing } });
      return;
    }

    await prisma.course.update({
      where: { id: course.id },
      data: { isCompleted: true, completedAt: new Date() },
    });

    const certificate = await prisma.certificate.create({
      data: {
        userId: String(user._id || user.id),
        courseId: course.id,
        courseName: course.title,
        userName: user.name,
        issuedAt: new Date(),
      },
    });

    // Neither notification path may block completing the course
    emailService
      .sendCertificateEarned(user.email, user.name, course.title, certificate.id.toString())
      .catch(() => {});
    notificationService
      .courseCompleted(String(user._id || user.id), course.id, course.title)
      .catch(() => {});
    notificationService
      .certificateEarned(String(user._id || user.id), certificate.id, course.title)
      .catch(() => {});

    res.status(200).json({ success: true, data: certificate });
  } catch (error) {
    next(error);
  }
};

export const getSharedCourse = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    // The route used to declare ':token' while this read req.params.shareToken,
    // so the lookup ran with undefined and every share link answered 500.
    const { shareToken } = req.params;
    if (!shareToken) {
      throw new AppError('Shared course not found', 404);
    }

    // Selected rather than returned whole. A shared link is opened by strangers,
    // and the row carries the owner's account id — not a secret, but not theirs
    // to hand out either, and it is the field that lets someone tie two shared
    // courses to the same person.
    const course = await prisma.course.findUnique({
      where: { shareToken },
      select: {
        id: true,
        title: true,
        language: true,
        type: true,
        topics: true,
        isCompleted: true,
        createdAt: true,
      },
    });
    if (!course) {
      throw new AppError('Shared course not found', 404);
    }

    res.status(200).json({ success: true, data: course });
  } catch (error) {
    next(error);
  }
};

export const generateAudio = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const user = req.user!;
    const limits = PLAN_LIMITS[user.plan as keyof typeof PLAN_LIMITS];

    if (!limits.allowAudio) {
      throw new AppError(
        'Audio generation is not available on the free plan. Please upgrade.',
        403
      );
    }

    // Demo courses live in memory, not in the database, so there is no row to
    // check ownership against.
    const isDemo = String(user._id) === 'demo-user-id-001' || req.params.id.startsWith('demo-');
    if (!isDemo) {
      await requireOwnedCourse(req.params.id, String(user._id));
    }

    res.status(200).json({
      success: true,
      message: 'Audio generation is handled client-side using the Web Speech API.',
    });
  } catch (error) {
    next(error);
  }
};


/**
 * Issues a short-lived signed link for a download.
 *
 * Ownership and plan are checked here, on an authenticated request, because
 * `window.open` cannot send an Authorization header — so the download route
 * itself has only the token to go on.
 */
export const getDownloadToken = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const format = req.query.format === 'ppt' ? 'ppt' : 'pdf';
    const user = req.user!;
    const userId = String(user._id || (user as any).id);

    let course: any = getDemoCourse(req.params.id);
    if (!course) {
      course = await prisma.course.findUnique({ where: { id: req.params.id } });
    }
    if (!course) {
      throw new AppError('Course not found', 404);
    }

    const isDemo = userId === 'demo-user-id-001';
    if (!isDemo && course.userId !== userId) {
      throw new AppError('Not authorized to export this course', 403);
    }

    if (format === 'ppt') {
      const limits = PLAN_LIMITS[user.plan as keyof typeof PLAN_LIMITS];
      if (!limits.allowPptExport) {
        throw new AppError('PowerPoint export requires a paid plan.', 403);
      }
    }

    const token = createDownloadToken(format, course.id || req.params.id, userId);
    res.json({
      success: true,
      data: { url: `/api/courses/${req.params.id}/export/${format}?t=${token}` },
    });
  } catch (error) {
    next(error);
  }
};

export const exportPDF = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    let course: any = getDemoCourse(req.params.id);
    if (!course) {
      course = await prisma.course.findUnique({ where: { id: req.params.id } });
    }
    if (!course) {
      throw new AppError('Course not found', 404);
    }

    // A course is private. This route used to be open to anyone holding the
    // link, because the download is opened in a new tab and cannot send an
    // Authorization header; a signed token carries that authorisation instead.
    const sessionUserId = req.user ? String(req.user._id || (req.user as any).id) : null;
    const tokenUserId = verifyDownloadToken(req.query.t, 'pdf', course.id || req.params.id);
    const allowed =
      course.userId === 'demo-user-id-001' ||
      (sessionUserId && course.userId === sessionUserId) ||
      (tokenUserId && (tokenUserId === course.userId || tokenUserId === 'demo-user-id-001'));

    if (!allowed) {
      throw new AppError('This download link is invalid or has expired.', 403);
    }

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(buildCourseDocument(course));
  } catch (error) {
    next(error);
  }
};

export const exportPPT = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    let course: any = getDemoCourse(req.params.id);
    if (!course) {
      course = await prisma.course.findUnique({ where: { id: req.params.id } });
    }
    if (!course) {
      throw new AppError('Course not found', 404);
    }

    // Reached either from an authenticated call or, when opened in a new tab,
    // with a signed token. The plan check happened when the token was issued.
    const tokenUserId = verifyDownloadToken(req.query.t, 'ppt', course.id || req.params.id);

    if (!tokenUserId) {
      const user = req.user;
      if (!user) {
        throw new AppError('This download link is invalid or has expired.', 403);
      }
      const userId = String(user._id || (user as any).id);
      if (course.userId !== userId && userId !== 'demo-user-id-001') {
        throw new AppError('Not authorized to export this course', 403);
      }
      const limits = PLAN_LIMITS[user.plan as keyof typeof PLAN_LIMITS];
      if (!limits.allowPptExport) {
        throw new AppError('PowerPoint export requires a paid plan.', 403);
      }
    } else if (tokenUserId !== course.userId && tokenUserId !== 'demo-user-id-001') {
      throw new AppError('This download link is invalid or has expired.', 403);
    }

    const pptBuffer = await exportService.generatePPT(course);

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation'
    );
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${encodeURIComponent(course.title)}.pptx"`
    );
    res.send(pptBuffer);
  } catch (error) {
    next(error);
  }
};
