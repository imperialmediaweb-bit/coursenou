import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middleware/auth';
import { AppError } from '../utils/AppError';
import { PLAN_PRICES } from '../utils/planLimits';
import prisma from '../utils/prisma';
import { reconcileSubscription } from '../services/reconcileService';

export const getPlans = async (
  _req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const plans = [
      {
        id: 'free',
        name: 'Free',
        price: 0,
        currency: 'usd',
        features: [
          'Up to 5 topics per course',
          'Up to 10 courses',
          'Image-based courses',
          'Ad-supported',
        ],
      },
      {
        id: 'monthly',
        name: PLAN_PRICES.monthly.label,
        price: PLAN_PRICES.monthly.amount,
        currency: PLAN_PRICES.monthly.currency,
        features: [
          'Up to 20 topics per course',
          'Unlimited courses',
          'Video & audio courses',
          'PowerPoint export',
          'No ads',
        ],
      },
      {
        id: 'yearly',
        name: PLAN_PRICES.yearly.label,
        price: PLAN_PRICES.yearly.amount,
        currency: PLAN_PRICES.yearly.currency,
        features: [
          'Up to 20 topics per course',
          'Unlimited courses',
          'Video & audio courses',
          'PowerPoint export',
          'No ads',
        ],
      },
    ];

    res.json(plans);
  } catch (error) {
    next(error);
  }
};

export const getSubscription = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (String(req.user!._id) === 'demo-user-id-001') {
      res.json({ subscription: null, plan: req.user!.plan, planExpiresAt: req.user!.planExpiresAt });
      return;
    }
    const subscription = await prisma.subscription.findFirst({
      where: {
        userId: req.user!._id as string,
        status: 'active',
      },
    });

    res.json({
      subscription,
      plan: req.user!.plan,
      planExpiresAt: req.user!.planExpiresAt,
    });
  } catch (error) {
    next(error);
  }
};

export const getInvoices = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (String(req.user!._id) === 'demo-user-id-001') {
      res.json({ success: true, data: [] });
      return;
    }
    const invoices = await prisma.invoice.findMany({
      where: { userId: req.user!._id as string },
      orderBy: { createdAt: 'desc' },
    });
    res.json(invoices);
  } catch (error) {
    next(error);
  }
};

export const downloadInvoice = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const invoice = await prisma.invoice.findUnique({ where: { id: req.params.id } });
    if (!invoice) {
      throw new AppError('Invoice not found', 404);
    }

    if (invoice.userId !== req.user!._id) {
      throw new AppError('Not authorized to access this invoice', 403);
    }

    // A printable page rather than a PDF. This used to render through
    // Puppeteer, which is not available on Railway — the build skips its
    // browser download — so the route failed in production; and where a
    // browser did exist, the PDF came back as a Uint8Array that res.send
    // serialised as JSON, so the "invoice" was a file of numbers. The
    // certificate and the course export already work this way: the browser
    // saves the page as a PDF.
    const esc = (value: string): string =>
      value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    const capitalise = (value: string): string => value.charAt(0).toUpperCase() + value.slice(1);
    const amount = `${invoice.amount.toFixed(2)} ${invoice.currency.toUpperCase()}`;
    const issued = new Date(invoice.createdAt).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Invoice ${esc(invoice.id)} — Coursbit</title>
<style>
  body { font-family: Arial, sans-serif; margin: 40px; color: #333; }
  .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #6366f1; padding-bottom: 20px; margin-bottom: 30px; }
  .header h1 { color: #6366f1; margin: 0; }
  .invoice-info { text-align: right; }
  .invoice-info p { margin: 4px 0; color: #666; }
  table { width: 100%; border-collapse: collapse; margin-top: 16px; }
  th { background-color: #f3f4f6; text-align: left; padding: 10px; border-bottom: 1px solid #e5e7eb; }
  td { padding: 10px; border-bottom: 1px solid #e5e7eb; }
  .total { text-align: right; margin-top: 20px; font-size: 18px; font-weight: bold; color: #6366f1; }
  .footer { margin-top: 60px; text-align: center; color: #9ca3af; font-size: 12px; }
  .hint { margin-bottom: 24px; padding: 10px 14px; background: #eef2ff; border-radius: 8px; font-size: 13px; color: #4338ca; }
  @media print { .hint { display: none; } }
</style>
</head>
<body>
  <p class="hint">To save a copy, use your browser's Print and choose "Save as PDF".</p>
  <div class="header">
    <h1>Coursbit</h1>
    <div class="invoice-info">
      <p><strong>Invoice</strong></p>
      <p>ID: ${esc(invoice.id)}</p>
      <p>Date: ${esc(issued)}</p>
    </div>
  </div>
  <p><strong>Billed to:</strong> ${esc(req.user!.name)} (${esc(req.user!.email)})</p>
  <table>
    <thead>
      <tr><th>Description</th><th>Plan</th><th>Provider</th><th>Status</th><th>Amount</th></tr>
    </thead>
    <tbody>
      <tr>
        <td>Coursbit subscription</td>
        <td>${esc(capitalise(invoice.plan))}</td>
        <td>${esc(capitalise(invoice.provider))}</td>
        <td>${esc(invoice.status.toUpperCase())}</td>
        <td>${esc(amount)}</td>
      </tr>
    </tbody>
  </table>
  <div class="total">Total: ${esc(amount)}</div>
  <div class="footer">
    <p>Thank you for your subscription.</p>
    <p>&copy; ${new Date().getFullYear()} Coursbit</p>
  </div>
</body>
</html>`;

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.send(html);
  } catch (error) {
    next(error);
  }
};

/**
 * Recovers a payment whose webhook never arrived.
 *
 * Called when someone comes back from checkout. If the provider says they have
 * an active subscription and this account is still on the free plan, the
 * subscription is activated here rather than leaving a paying customer locked
 * out until somebody notices.
 */
export const reconcile = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const userId = String(req.user!._id || (req.user as any).id);
    if (userId === 'demo-user-id-001') {
      res.json({ success: true, data: { activated: false, reason: 'Demo account' } });
      return;
    }

    const result = await reconcileSubscription(userId);

    if (result.activated) {
      console.log(`Reconciled ${result.provider} subscription for ${userId} — webhook had not arrived`);
    }

    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};
