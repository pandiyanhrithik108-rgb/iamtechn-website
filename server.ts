import express from 'express';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { generateSitemapXml } from './src/utils/sitemapGenerator';
import { servicesData, SERVICE_SLUG_REDIRECTS } from './src/data/servicesData';
import { solutionsData } from './src/data/solutionsData';
import { industriesData } from './src/data/industriesData';
import { coursesData } from './src/data/coursesData';
import { insightsData } from './src/data/insightsData';
import { projectsData } from './src/data/projectsData';
import { ALL_LOCATION_PAGES } from './src/data/location-seo';
import {
  DEFAULT_TIMEOUT_MS,
  ERROR_FALLBACK_TEXT,
  generateChatResponse,
} from './api/_lib/gemini.js';
import {
  validateAndFormatChatMessages,
  validateCourseEnquiryPayload,
} from './api/_lib/validation.js';
import { checkRateLimit, getClientIp } from './api/_lib/rateLimit.js';
import { formatFriendlyChatError } from './api/_lib/http.js';
import {
  recordCourseEnquiry,
} from './api/_lib/courseEnquiryStore.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const isProduction = process.env.NODE_ENV === 'production';
const PORT = parseInt(process.env.PORT || '3000', 10);

const STATIC_KNOWN_ROUTES = new Set<string>([
  '/',
  '/services',
  '/solutions',
  '/training',
  '/internship/student',
  '/internship/professional',
  '/industries',
  '/portfolio',
  '/case-studies',
  '/technology',
  '/insights',
  '/about',
  '/careers',
  '/faq',
  '/locations',
  '/verify',
  '/contact',
  '/contact/consultation',
  '/privacy-policy',
  '/terms',
  '/admin',
  '/certificate-generator',
]);

const DYNAMIC_KNOWN_ROUTES = new Set<string>([
  ...servicesData.map((s) => `/services/${(s.slug || s.id).trim()}`),
  ...solutionsData.map((s) => `/solutions/${s.id.trim()}`),
  ...industriesData.map((i) => `/industries/${i.id.trim()}`),
  ...coursesData.map((c) => `/training/${c.id.trim()}`),
  ...insightsData.map((a) => `/insights/${a.slug.trim()}`),
  ...projectsData.map((p) => `/case-studies/${p.id.trim()}`),
  ...ALL_LOCATION_PAGES.map((l) => `/${l.slug.trim().replace(/^\/+|\/+$/g, '')}`),
]);

function isKnownAppRoute(rawPath: string): boolean {
  const normalized = rawPath === '/' ? '/' : rawPath.replace(/\/+$/, '');
  if (STATIC_KNOWN_ROUTES.has(normalized) || DYNAMIC_KNOWN_ROUTES.has(normalized)) {
    return true;
  }
  // Support /verify/:certificateId verification links
  if (/^\/verify\/[^/]+$/.test(normalized)) {
    return true;
  }
  return false;
}

const app = express();
app.set('trust proxy', 1);
app.use(express.json());

// Enforce X-Robots-Tag headers for private, parameterized verification, and API routes
app.use((req, res, next) => {
  const cleanPath = req.path === '/' ? '/' : req.path.replace(/\/+$/, '');
  if (
    cleanPath === '/admin' ||
    cleanPath.startsWith('/admin/') ||
    cleanPath === '/certificate-generator' ||
    cleanPath.startsWith('/api/')
  ) {
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  } else if (/^\/verify\/[^/]+$/.test(cleanPath)) {
    res.setHeader('X-Robots-Tag', 'noindex');
  }
  return next();
});

// Serve /robots.txt as real text/plain file (never index.html)
app.get('/robots.txt', (_req, res) => {
  const robotsPath = path.resolve(__dirname, isProduction ? 'dist' : 'public', 'robots.txt');
  const fallbackPublicPath = path.resolve(__dirname, 'public', 'robots.txt');
  const targetPath = fs.existsSync(robotsPath) ? robotsPath : fallbackPublicPath;
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  return res.sendFile(targetPath);
});

// Serve /sitemap.xml dynamically from data files as real application/xml (never index.html)
app.get('/sitemap.xml', (_req, res) => {
  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  return res.send(generateSitemapXml());
});

// Redirect HTTP and non-www iamtechni.in to https://www.iamtechni.in
app.use((req, res, next) => {
  const host = (req.headers.host || '').split(':')[0].toLowerCase();
  const forwardedProto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim().toLowerCase();
  const isLocalHost = host === 'localhost' || host === '127.0.0.1' || host === '0.0.0.0';

  if (host === 'iamtechni.in' || (!isLocalHost && host === 'www.iamtechni.in' && forwardedProto === 'http')) {
    return res.redirect(301, `https://www.iamtechni.in${req.originalUrl}`);
  }
  return next();
});

// Redirect legacy / alias slugs to canonical routes
const LEGACY_ROUTE_REDIRECTS: Record<string, string> = {
  '/custom-software-development-pondicherry': '/software-development-company-pondicherry',
  '/custom-software-development-pondicherry/': '/software-development-company-pondicherry',
  '/seo-company-pondicherry': '/local-seo-services-pondicherry',
  '/seo-company-pondicherry/': '/local-seo-services-pondicherry',
  '/consultation': '/contact/consultation',
  '/consultation/': '/contact/consultation',
  '/courses': '/training',
  '/courses/': '/training',
  '/services/mobile': '/services/mobile-apps',
  '/services/mobile/': '/services/mobile-apps',
  '/services/cloud': '/services/cloud-devops',
  '/services/cloud/': '/services/cloud-devops',
  '/services/marketing': '/services/digital-marketing',
  '/services/marketing/': '/services/digital-marketing',
};

app.use((req, res, next) => {
  const target = LEGACY_ROUTE_REDIRECTS[req.path];
  if (target) {
    return res.redirect(301, target);
  }
  return next();
});

// Redirect duplicate/alias service slugs (e.g. website-development -> web-development) to canonical slugs
app.get(['/services/:slug', '/services/:slug/'], (req, res, next) => {
  const rawSlug = (req.params.slug || '').trim().replace(/\/+$/, '');
  const canonicalSlug = SERVICE_SLUG_REDIRECTS[rawSlug];
  if (canonicalSlug && canonicalSlug !== rawSlug) {
    return res.redirect(301, `/services/${canonicalSlug}`);
  }
  return next();
});

// Gemini Multi-Turn Chat & Advisor API Endpoint
const handleChatRequest: express.RequestHandler = async (req, res) => {
  try {
    const clientIp = getClientIp(req.headers as Record<string, string | string[] | undefined>) || req.ip || 'unknown';
    const rate = checkRateLimit(clientIp, 'chat', 20, 60_000);
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSeconds));
      return res.status(429).json({
        error: `Too many chat requests. Please wait ${rate.retryAfterSeconds} seconds before trying again.`,
        fallbackText: ERROR_FALLBACK_TEXT,
        text: ERROR_FALLBACK_TEXT,
      });
    }

    const validation = validateAndFormatChatMessages(req.body);
    if (!validation.ok) {
      return res.status(400).json({
        error: validation.error,
        fallbackText: ERROR_FALLBACK_TEXT,
      });
    }

    const result = await generateChatResponse(validation.contents, DEFAULT_TIMEOUT_MS);
    return res.json({ text: result.text, reply: result.reply });
  } catch (error: any) {
    console.error('Error generating Gemini chat response:', error);
    const friendly = formatFriendlyChatError(error);
    return res.status(friendly.statusCode).json({
      error: friendly.error,
      fallbackText: friendly.fallbackText,
      text: friendly.fallbackText,
    });
  }
};

app.post('/api/chat', handleChatRequest);
app.post('/api/advisor', handleChatRequest);

// Course Enquiry Submission Endpoint
app.post('/api/course-enquiry', (req, res) => {
  try {
    const clientIp = getClientIp(req.headers as Record<string, string | string[] | undefined>) || req.ip || 'unknown';
    const rate = checkRateLimit(clientIp, 'course-enquiry', 10, 60_000);
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSeconds));
      return res.status(429).json({
        error: `Too many enquiry submissions. Please wait ${rate.retryAfterSeconds} seconds before trying again.`,
      });
    }

    const validation = validateCourseEnquiryPayload(req.body);
    if (!validation.ok) {
      return res.status(400).json({ error: validation.error });
    }

    const newEnquiry = validation.enquiry;
    recordCourseEnquiry(newEnquiry);

    return res.status(201).json({
      success: true,
      referenceId: newEnquiry.id,
      message: `Enquiry received for ${newEnquiry.course}. Our academic counselor will contact you within 24 hours.`,
      enquiry: {
        id: newEnquiry.id,
        course: newEnquiry.course,
        fullName: newEnquiry.fullName,
        createdAt: newEnquiry.createdAt,
      },
    });
  } catch (err: any) {
    console.error('Error handling course enquiry:', err);
    return res.status(500).json({ error: 'Internal server error processing enquiry' });
  }
});

app.all('/api/certificate-status', async (req, res) => {
  const { default: handler } = await import('./api/certificate-status.js');
  await handler(req as any, res as any);
});

app.all('/api/certificate-otp-send', async (req, res) => {
  const { default: handler } = await import('./api/certificate-otp-send.js');
  await handler(req as any, res as any);
});

app.all('/api/certificate-otp-verify', async (req, res) => {
  const { default: handler } = await import('./api/certificate-otp-verify.js');
  await handler(req as any, res as any);
});

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
  });
});

async function startServer() {
  let viteServer: { close: () => Promise<void> } | null = null;

  if (!isProduction) {
    app.use(express.static(path.resolve(__dirname, 'public'), { redirect: false, index: false }));

    const disableHmr = process.env.DISABLE_HMR === 'true';
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ...(disableHmr ? { hmr: false, ws: false } : {}),
      },
      appType: 'custom',
    });
    viteServer = vite;

    app.use(vite.middlewares);

    app.get('*', async (req, res, next) => {
      if (
        req.path.startsWith('/api/') ||
        req.path.startsWith('/@') ||
        req.path.startsWith('/src/') ||
        req.path.startsWith('/node_modules/')
      ) {
        return next();
      }

      // Unknown static asset extension -> 404
      if (path.extname(req.path)) {
        return res.status(404).type('text/plain').send('Not Found');
      }

      try {
        const templatePath = path.resolve(__dirname, 'index.html');
        const template = fs.readFileSync(templatePath, 'utf-8');
        const html = await vite.transformIndexHtml(req.originalUrl, template);
        const status = isKnownAppRoute(req.path) ? 200 : 404;
        return res.status(status).set({ 'Content-Type': 'text/html' }).end(html);
      } catch (e) {
        vite.ssrFixStacktrace(e as Error);
        return next(e);
      }
    });
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir, { redirect: false, index: false }));

    app.get('*', (req, res) => {
      if (req.path.startsWith('/api/') || path.extname(req.path)) {
        return res.status(404).type('text/plain').send('Not Found');
      }

      const normalized = req.path === '/' ? '/' : req.path.replace(/\/+$/, '');
      if (!isKnownAppRoute(normalized)) {
        const notFoundPath = path.join(distDir, '404.html');
        if (fs.existsSync(notFoundPath)) {
          return res.status(404).sendFile(notFoundPath);
        }
        return res.status(404).type('text/plain').send('404 Page Not Found');
      }

      if (normalized === '/') {
        return res.status(200).sendFile(path.join(distDir, 'index.html'));
      }

      const relSegments = normalized.replace(/^\/+/, '').split('/');
      const prerenderedPath = path.join(distDir, ...relSegments, 'index.html');
      if (fs.existsSync(prerenderedPath)) {
        return res.status(200).sendFile(prerenderedPath);
      }

      if (normalized.startsWith('/verify/')) {
        const verifyFallback = path.join(distDir, 'verify', 'index.html');
        if (fs.existsSync(verifyFallback)) {
          return res.status(200).sendFile(verifyFallback);
        }
      }

      return res.status(200).sendFile(path.join(distDir, 'index.html'));
    });
  }

  const maxListenAttempts = 8;
  let activeServer: ReturnType<typeof app.listen> | null = null;

  for (let attempt = 1; attempt <= maxListenAttempts; attempt += 1) {
    try {
      activeServer = await new Promise<ReturnType<typeof app.listen>>((resolve, reject) => {
        const server = app.listen(PORT, '0.0.0.0', () => {
          console.log(`IAMTECHNI server running at http://0.0.0.0:${PORT}`);
          resolve(server);
        });
        server.once('error', (err: NodeJS.ErrnoException) => {
          reject(err);
        });
      });
      break;
    } catch (err) {
      const errnoErr = err as NodeJS.ErrnoException;
      if (errnoErr?.code === 'EADDRINUSE' && attempt < maxListenAttempts) {
        await new Promise((r) => setTimeout(r, 400));
        continue;
      }
      throw err;
    }
  }

  if (activeServer) {
    activeServer.on('error', (err) => {
      console.error('IAMTECHNI server error:', err);
    });

    const shutdown = async () => {
      try {
        activeServer?.closeAllConnections?.();
        await new Promise<void>((resolve) => {
          activeServer?.close(() => resolve());
        });
        await viteServer?.close();
      } catch {
        // Ignore cleanup errors during shutdown
      } finally {
        process.exit(0);
      }
    };

    process.once('SIGINT', shutdown);
    process.once('SIGTERM', shutdown);
  }
}

startServer().catch((err) => {
  console.error('Failed to start IAMTECHNI server:', err);
  process.exit(1);
});
