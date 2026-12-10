import dotenv from 'dotenv';
dotenv.config();

import crypto from 'crypto';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import path from 'path';
import prisma from './utils/prisma';
import { globalLimiter } from './middleware/rateLimiter';
import { errorHandler } from './middleware/errorHandler';
import { seedLegalPages } from './utils/seed';
import { applyStoredSecrets } from './services/secretsService';
import { currentAnalyticsHosts, getSiteSettings } from './services/siteSettings';
import { loadShell } from './services/htmlShell';
import { appShell, robots, sitemap } from './controllers/seoController';

// Startup validation: ensure JWT secrets exist. If not set, derive STABLE
// secrets from DATABASE_URL (unique per deployment, never in source, and —
// crucially — identical across restarts/redeploys so sessions survive).
// A purely random fallback would invalidate every user session on deploy.
const deriveSecret = (label: string): string =>
  crypto
    .createHash('sha256')
    .update(`${label}:${process.env.DATABASE_URL || 'coursbit-local'}`)
    .digest('hex');

if (!process.env.JWT_SECRET) {
  process.env.JWT_SECRET = deriveSecret('jwt-access');
  console.warn('WARNING: JWT_SECRET not set — derived a stable secret from DATABASE_URL. Set JWT_SECRET explicitly for production.');
}
if (!process.env.JWT_REFRESH_SECRET) {
  process.env.JWT_REFRESH_SECRET = deriveSecret('jwt-refresh');
  console.warn('WARNING: JWT_REFRESH_SECRET not set — derived a stable secret from DATABASE_URL. Set JWT_REFRESH_SECRET explicitly for production.');
}

// Route imports
import authRoutes from './routes/authRoutes';
import userRoutes from './routes/userRoutes';
import courseRoutes from './routes/courseRoutes';
import quizRoutes from './routes/quizRoutes';
import notesRoutes from './routes/notesRoutes';
import certificateRoutes from './routes/certificateRoutes';
import billingRoutes from './routes/billingRoutes';
import stripeRoutes from './routes/stripeRoutes';
import paypalRoutes from './routes/paypalRoutes';
import razorpayRoutes from './routes/razorpayRoutes';
import paystackRoutes from './routes/paystackRoutes';
import adminRoutes from './routes/adminRoutes';
import publicRoutes from './routes/publicRoutes';
import chatRoutes from './routes/chatRoutes';
import flashcardRoutes from './routes/flashcardRoutes';
import progressRoutes from './routes/progressRoutes';
import ratingRoutes from './routes/ratingRoutes';
import bookmarkRoutes from './routes/bookmarkRoutes';
import summaryRoutes from './routes/summaryRoutes';
import duplicateRoutes from './routes/duplicateRoutes';
import exportRoutes from './routes/exportRoutes';
import gamificationRoutes from './routes/gamificationRoutes';
import ogRoutes from './routes/ogRoutes';
import templateRoutes from './routes/templateRoutes';
import notificationRoutes from './routes/notificationRoutes';

const app = express();

// Railway (and most PaaS) sit behind a reverse proxy that sets
// X-Forwarded-For. Without this, express-rate-limit throws a
// ValidationError on every request in production.
app.set('trust proxy', 1);

// Security
//
// The script hosts come from the analytics snippet saved in the admin panel.
// Without that, pasting a vendor's snippet appears to do nothing: the browser
// blocks the third-party script under this policy and says so only in its
// console, so the operator concludes the feature is broken. Reading the hosts
// back out of the snippet keeps the policy closed to everything except the
// vendor actually configured, and reading them from the settings cache keeps
// the header in step with the page rather than a minute behind it.
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  crossOriginOpenerPolicy: false,
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'", () => currentAnalyticsHosts().join(' ')],
      workerSrc: ["'self'", "blob:"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      imgSrc: ["'self'", "data:", "https:", "http:"],
      connectSrc: ["'self'", "https:", "http:"],
    },
  },
}));
// The app and the API share one origin in production, so most requests never
// need CORS at all. The fallback used to be `true`, which echoes back whatever
// origin asked — with credentials allowed, that let any website read the
// responses to requests carrying a signed-in user's cookie. Now only origins
// that are actually ours are allowed: FRONTEND_URL if the frontend is ever
// hosted separately, and the Vite dev server outside production.
const allowedOrigins = [
  process.env.FRONTEND_URL,
  process.env.NODE_ENV !== 'production' ? 'http://localhost:5173' : undefined,
]
  .filter((origin): origin is string => Boolean(origin))
  .map((origin) => origin.replace(/\/+$/, ''));

app.use(cors({
  origin: (origin, callback) => {
    // No Origin header means same-origin or a non-browser client — not a
    // cross-site request, so nothing to decide.
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    return callback(null, false);
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

// Webhook signatures are computed over the exact bytes the provider sent.
// Re-serialising a parsed object can change key order or escaping and make a
// legitimate event fail verification, so these routes must see the raw buffer
// and therefore must be registered before express.json().
app.use('/api/stripe/webhook', express.raw({ type: 'application/json' }));
app.use('/api/razorpay/webhook', express.raw({ type: 'application/json' }));
app.use('/api/paystack/webhook', express.raw({ type: 'application/json' }));

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Rate limiting — API only. Mounted globally it also counted the JS chunks,
// CSS and images of the app itself, so simply loading a page burned a tenth
// of the allowance and active users were served 429s.
app.use('/api', globalLimiter);

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Version — lets us verify which build is actually live on Railway
const BUILD_TIME = new Date().toISOString();
app.get('/api/version', (_req, res) => {
  res.json({ buildStarted: BUILD_TIME, node: process.version });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/courses', courseRoutes);
app.use('/api/quiz', quizRoutes);
app.use('/api/notes', notesRoutes);
app.use('/api/certificates', certificateRoutes);
app.use('/api/billing', billingRoutes);
app.use('/api/stripe', stripeRoutes);
app.use('/api/paypal', paypalRoutes);
app.use('/api/razorpay', razorpayRoutes);
app.use('/api/paystack', paystackRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api', publicRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/flashcards', flashcardRoutes);
app.use('/api/progress', progressRoutes);
app.use('/api/ratings', ratingRoutes);
app.use('/api/bookmarks', bookmarkRoutes);
app.use('/api/summary', summaryRoutes);
app.use('/api/duplicate', duplicateRoutes);
app.use('/api/export', exportRoutes);
app.use('/api/gamification', gamificationRoutes);
app.use('/api/og', ogRoutes);
app.use('/api/templates', templateRoutes);
app.use('/api/notifications', notificationRoutes);

// Serve frontend static files in production.
// Hashed assets can be cached forever; index.html must never be cached,
// otherwise browsers keep loading stale JS bundles after a deploy.
const frontendDist = path.join(__dirname, '../../frontend/dist');
loadShell(frontendDist);

// Both are generated from the database rather than kept as files, so a post
// published this morning is in the sitemap this morning. Registered before the
// static middleware so a stale copy in the build cannot shadow them.
app.get('/robots.txt', robots);
app.get('/sitemap.xml', sitemap);

app.use(express.static(frontendDist, {
  index: false,
  maxAge: '1y',
  setHeaders: (res, filePath) => {
    if (filePath.endsWith('.html')) {
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    }
  },
}));

// API 404 handler (only for /api routes)
app.use('/api/*', (_req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// SPA fallback. The same bundle for every route, but the head is rewritten
// per URL — a crawler, a chat unfurl and a social card all read this response
// and never run the JavaScript, so the title has to be true before React boots.
app.get('*', appShell);

// Error handler
app.use(errorHandler);

// Database connection and server start
const PORT = process.env.PORT || 3001;

// Start server, then connect to Postgres
app.listen(parseInt(PORT as string), '0.0.0.0', async () => {
  console.log(`Server running on port ${PORT}`);
  try {
    await prisma.$connect();
    console.log('Connected to PostgreSQL');
    // Seed demo account
    const bcrypt = require('bcryptjs');
    const existing = await prisma.user.findUnique({ where: { email: 'demo@coursbit.com' } });
    if (!existing) {
      await prisma.user.create({
        data: {
          name: 'Demo User',
          email: 'demo@coursbit.com',
          password: await bcrypt.hash('demo123456', 12),
          role: 'user',
          plan: 'monthly',
          planExpiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
          aiProvider: 'gemini',
        },
      });
      console.log('Demo account seeded: demo@coursbit.com / demo123456');
    }

    await seedLegalPages();

    // Credentials entered in the admin panel are stored encrypted and applied
    // here, so the rest of the code keeps reading process.env exactly as it
    // does when they come from the hosting environment. Re-read periodically so
    // a change made in the panel takes effect without a restart.
    const applied = await applyStoredSecrets();
    if (applied > 0) {
      console.log(`Applied ${applied} setting(s) saved in the admin panel`);
    }
    setInterval(() => { applyStoredSecrets().catch(() => {}); }, 60_000).unref();

    // Warms the settings cache, so the first page served already carries the
    // operator's analytics snippet and a policy that permits it.
    await getSiteSettings(true);
  } catch (err: any) {
    console.error('DB connection issue:', err.message);
    console.log('Demo login still works without DB');
  }
});

export default app;
