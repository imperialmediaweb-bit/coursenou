import type { Prisma } from '@prisma/client';

/** One lesson inside a topic, as stored in Course.topics. */
export interface CourseSubtopic {
  title: string;
  content: string;
  imageUrl?: string | null;
  videoUrl?: string | null;
}

/** One topic of a course, as stored in Course.topics. */
export interface CourseTopic {
  title: string;
  subtopics: CourseSubtopic[];
}

/**
 * Reads Course.topics, a JSON column, as typed topics. A course is always
 * written through generation or duplication, which store this shape; anything
 * that is not an array reads as an empty course rather than throwing.
 */
export function courseTopics(topics: Prisma.JsonValue | unknown): CourseTopic[] {
  return Array.isArray(topics) ? (topics as unknown as CourseTopic[]) : [];
}

/** The minimum a renderer needs, satisfied by stored and demo courses alike. */
export interface RenderableCourse {
  title: string;
  language: string;
  topics: Prisma.JsonValue | CourseTopic[];
}

/** One quiz question, as stored in Quiz.questions. */
export interface StoredQuizQuestion {
  question: string;
  options: string[];
  correctAnswer: number;
  explanation: string;
}

/** One flashcard with its review state, as stored in Flashcard.cards. */
export interface StoredFlashcard {
  front: string;
  back: string;
  difficulty: 'easy' | 'medium' | 'hard';
  lastReviewed: Date | string | null;
  nextReview: Date | string | null;
  correctCount: number;
  incorrectCount: number;
}
