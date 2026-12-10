import type { Course } from '@prisma/client';
import prisma from './prisma';
import { AppError } from './AppError';

/**
 * Loads a course and confirms it belongs to the caller.
 *
 * Call it first in every handler that takes a course id. Missing and
 * not-yours are distinct (404 / 403) because the interface shows a different
 * message for each.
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
