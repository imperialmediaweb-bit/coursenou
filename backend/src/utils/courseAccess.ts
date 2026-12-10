import type { Course } from '@prisma/client';
import prisma from './prisma';
import { AppError } from './AppError';

/**
 * Loads a course and confirms it belongs to the caller.
 *
 * Every route that takes a course id needs this check, and it used to be
 * written out by hand in each controller. Six of them never got it: notes,
 * progress, flashcards, ratings, bookmarks and the audio endpoint all
 * accepted any course id at all, so one account could read another's rating
 * feedback and attach records to courses it did not own. One function, called
 * first, is harder to forget than the same four lines copied into each handler.
 *
 * Missing and not-yours are reported differently on purpose: 404 and 403 are
 * what the existing handlers already returned, and the interface relies on the
 * distinction to show the right message.
 */
export async function requireOwnedCourse(courseId: string, userId: string): Promise<Course> {
  const course = await prisma.course.findUnique({ where: { id: courseId } });
  if (!course) {
    throw new AppError('Course not found', 404);
  }
  if (course.userId !== userId) {
    throw new AppError('Not authorized to access this course', 403);
  }
  return course;
}
