import { AppError } from './AppError';
import { budgetStatus, userBudgetStatus } from '../services/usageService';

/**
 * Stops generation once a month's AI budget is spent.
 *
 * Two ceilings: the platform one (AI_MONTHLY_BUDGET_USD) stops the bill, and
 * the per-account one (AI_USER_MONTHLY_BUDGET_USD) stops a single account from
 * exhausting the platform budget for everyone else. Each is off when unset.
 */
export async function assertWithinBudget(userId?: string): Promise<void> {
  const platform = await budgetStatus();

  if (platform.exceeded) {
    console.error(
      `AI budget reached: $${platform.spent.toFixed(2)} of $${platform.limit} this month. Generation is paused.`
    );
    throw new AppError(
      'Course generation is temporarily paused. Please try again later or contact support.',
      503
    );
  }

  if (!userId) return;

  const account = await userBudgetStatus(userId);
  if (account.exceeded) {
    console.warn(
      `Account ${userId} reached its monthly AI allowance: $${account.spent.toFixed(2)} of $${account.limit}.`
    );
    // 429 rather than 503: this account has had its share, the service itself
    // is fine, and the distinction matters to anyone reading the logs.
    throw new AppError(
      'You have reached this month’s generation allowance for your account. It resets at the start of next month — contact support if you need more.',
      429
    );
  }
}
