import express from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const SESSION_SECRET = process.env.ADMIN_SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const TOKEN_TTL_MS = 1000 * 60 * 60 * 8; // 8 hours

interface ClaimedAdminStore {
  username: string;
  salt: string;
  passwordHash: string;
}

let claimedAdmin: ClaimedAdminStore | null = null;

function isEnvAdminConfigured(): boolean {
  return Boolean(process.env.ADMIN_USERNAME && process.env.ADMIN_PASSWORD);
}

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function safeEqualString(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) {
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

function signSessionToken(username: string): string {
  const payload = Buffer.from(
    JSON.stringify({
      sub: username,
      role: 'admin',
      exp: Date.now() + TOKEN_TTL_MS,
    }),
    'utf8'
  ).toString('base64url');
  const signature = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  return `${payload}.${signature}`;
}

function verifySessionToken(token: string): { valid: boolean; username?: string } {
  const parts = token.split('.');
  if (parts.length !== 2) return { valid: false };
  const [payload, sig] = parts;
  if (!payload || !sig) return { valid: false };
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  if (!safeEqualString(sig, expectedSig)) return { valid: false };
  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      sub?: string;
      role?: string;
      exp?: number;
    };
    if (decoded.role !== 'admin' || !decoded.sub || typeof decoded.exp !== 'number') {
      return { valid: false };
    }
    if (Date.now() > decoded.exp) {
      return { valid: false };
    }
    return { valid: true, username: decoded.sub };
  } catch {
    return { valid: false };
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '512kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'diyar-jo' });
  });

  app.get('/api/admin/status', (_req, res) => {
    const envConfigured = isEnvAdminConfigured();
    res.json({
      envConfigured,
      claimed: envConfigured || claimedAdmin !== null,
    });
  });

  app.post('/api/admin/bootstrap', (req, res) => {
    if (isEnvAdminConfigured() || claimedAdmin !== null) {
      res.status(409).json({ error: 'بيانات الإدارة مهيأة ومقفلة مسبقاً.' });
      return;
    }
    const body = req.body as { username?: unknown; password?: unknown };
    const username = typeof body.username === 'string' ? body.username.trim() : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (username.length < 3 || username.length > 40 || password.length < 4 || password.length > 80) {
      res.status(400).json({ error: 'يرجى إدخال اسم مستخدم (3 أحرف على الأقل) وكلمة مرور (4 أحرف على الأقل).' });
      return;
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const passwordHash = hashPassword(password, salt);
    claimedAdmin = { username, salt, passwordHash };

    const token = signSessionToken(username);
    res.json({ token, username });
  });

  app.post('/api/admin/login', (req, res) => {
    const body = req.body as { username?: unknown; password?: unknown };
    const username = typeof body.username === 'string' ? body.username.trim() : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (!username || !password) {
      res.status(400).json({ error: 'يرجى إدخال اسم المستخدم وكلمة المرور.' });
      return;
    }

    if (isEnvAdminConfigured()) {
      const expectedUser = process.env.ADMIN_USERNAME || '';
      const expectedPass = process.env.ADMIN_PASSWORD || '';
      if (safeEqualString(username, expectedUser) && safeEqualString(password, expectedPass)) {
        const token = signSessionToken(username);
        res.json({ token, username });
        return;
      }
      res.status(401).json({ error: 'اسم المستخدم أو كلمة المرور غير صحيحة.' });
      return;
    }

    if (!claimedAdmin) {
      res.status(412).json({ error: 'لم يتم تهيئة بيانات الإدارة بعد. يرجى اعتمادها أولاً.' });
      return;
    }

    const candidateHash = hashPassword(password, claimedAdmin.salt);
    if (
      safeEqualString(username, claimedAdmin.username) &&
      safeEqualString(candidateHash, claimedAdmin.passwordHash)
    ) {
      const token = signSessionToken(username);
      res.json({ token, username });
      return;
    }

    res.status(401).json({ error: 'اسم المستخدم أو كلمة المرور غير صحيحة.' });
  });

  app.get('/api/admin/verify', (req, res) => {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
    if (!token) {
      res.status(401).json({ valid: false });
      return;
    }
    const result = verifySessionToken(token);
    if (!result.valid) {
      res.status(401).json({ valid: false });
      return;
    }
    res.json({ valid: true, username: result.username });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`DiyarJO server listening on port ${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
