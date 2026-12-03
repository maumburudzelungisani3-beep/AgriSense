import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import cron from 'node-cron';
import pool from './config/db';
import apiRoutes from './routes/api';
import { errorHandler } from './middleware/errorHandler';
import { getJwtSecret } from './middleware/farmAccess';
import { generateChiefManagerReport } from './services/chiefFarmManagerService';

dotenv.config();

// Fail fast in production if JWT_SECRET is missing or weak
getJwtSecret();

const app = express();
const PORT = process.env.PORT || 5000;
const isProd = process.env.NODE_ENV === 'production';

// Trust reverse proxy headers (Render, Railway, Fly.io, Nginx, Cloudflare)
app.set('trust proxy', 1);
app.disable('x-powered-by');

// Basic security headers (zero-dependency helmet equivalent)
app.use((_req: Request, res: Response, next: NextFunction) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'geolocation=(self), microphone=(self), camera=(self)');
  if (isProd) {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  next();
});

// Strict CORS configuration (always auto-allows same-origin requests)
const allowedOrigins = (process.env.CORS_ORIGINS || 'http://localhost:3000,http://localhost:5173')
  .split(',')
  .map((o) => o.trim().replace(/\/+$/, ''))
  .filter(Boolean);

const corsMiddleware = cors((req: Request, callback) => {
  const origin = req.headers.origin;
  if (!origin) {
    return callback(null, { origin: true, credentials: true });
  }

  const normalizedOrigin = origin.replace(/\/+$/, '');
  let isSameHost = false;
  try {
    const originHost = new URL(normalizedOrigin).host;
    const reqHost = req.get('x-forwarded-host') || req.get('host');
    if (reqHost && originHost === reqHost) {
      isSameHost = true;
    }
  } catch {
    isSameHost = false;
  }

  if (
    !isProd ||
    isSameHost ||
    allowedOrigins.includes('*') ||
    allowedOrigins.includes(normalizedOrigin)
  ) {
    return callback(null, { origin: true, credentials: true });
  }

  return callback(null, { origin: false });
});

app.use('/api', corsMiddleware);
app.use('/uploads', corsMiddleware);

// Simple in-memory rate limiter for auth endpoints (25 requests / 15 min per IP)
const authHits = new Map<string, { count: number; resetAt: number }>();
const authRateLimit = (req: Request, res: Response, next: NextFunction): void => {
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  const windowMs = 15 * 60 * 1000;
  const maxAttempts = isProd ? 25 : 200;
  const entry = authHits.get(ip);

  if (!entry || now > entry.resetAt) {
    authHits.set(ip, { count: 1, resetAt: now + windowMs });
    next();
    return;
  }

  entry.count += 1;
  if (entry.count > maxAttempts) {
    res.status(429).json({
      success: false,
      message: 'Too many authentication attempts. Please try again in 15 minutes.',
    });
    return;
  }
  next();
};

app.use(express.json({ limit: '20mb' }));
app.use(express.urlencoded({ extended: true, limit: '20mb' }));

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}
app.use('/uploads', express.static(uploadsDir));

// Health check endpoint
app.get('/api/health', async (_req, res) => {
  try {
    const dbCheck = await pool.query('SELECT NOW() as current_time');
    res.json({
      status: 'healthy',
      service: 'AgriSense AI Backend API',
      database: 'connected',
      databaseTime: dbCheck.rows[0].current_time,
      version: '1.0.0',
    });
  } catch (err: any) {
    res.status(500).json({ status: 'unhealthy', database: err.message });
  }
});

// Rate limit public auth routes
app.use('/api/auth/login', authRateLimit);
app.use('/api/auth/register', authRateLimit);

// Mount modular API routes
app.use('/api', apiRoutes);

// Serve built frontend bundle in production (or when SERVE_FRONTEND=true)
const frontendDist = path.resolve(__dirname, '../../frontend/dist');
if ((isProd || process.env.SERVE_FRONTEND === 'true') && fs.existsSync(frontendDist)) {
  app.use(
    express.static(frontendDist, {
      setHeaders: (res, filePath) => {
        if (filePath.endsWith('index.html') || filePath.endsWith('service-worker.js')) {
          res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
        }
      },
    })
  );
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/uploads') || req.path.startsWith('/assets/')) {
      return next();
    }
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.sendFile(path.join(frontendDist, 'index.html'));
  });
}

// Global Error Handler
app.use(errorHandler);

// Scheduled Proactive Background Intelligence (Every day at 06:00 AM)
cron.schedule('0 6 * * *', async () => {
  console.log('🤖 Running Scheduled Chief Farm Manager Proactive Analysis...');
  try {
    const farmsRes = await pool.query("SELECT id, name FROM farms WHERE status = 'active'");
    for (const farm of farmsRes.rows) {
      await generateChiefManagerReport(farm.id, 'daily_briefing');
      console.log(`Generated daily intelligence briefing for ${farm.name}`);
    }
  } catch (cronErr) {
    console.error('Error during scheduled Chief Farm Manager cron job:', cronErr);
  }
});

const server = app.listen(PORT, () => {
  console.log(`🚀 AgriSense AI Server running on port ${PORT}`);
  console.log(`🌱 Environment: ${process.env.NODE_ENV || 'development'}`);
});

// Graceful shutdown for container orchestrators (Docker, Render, Railway, K8s)
const shutdown = async (signal: string) => {
  console.log(`Received ${signal}. Closing server and database pool...`);
  server.close(async () => {
    await pool.end();
    process.exit(0);
  });
};

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
