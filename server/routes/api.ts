import crypto from 'crypto';
import express, { type NextFunction, type Request, type Response } from 'express';
import type { CipherMethod, LeaderboardPeriod } from '../../src/shared/types.js';
import {
  resolveDevvitIdentity,
  type DevvitIdentityContext,
} from '../reddit/devvitIdentity.js';
import { GameEngine } from '../services/gameEngine.js';

const SESSION_COOKIE = 'sl_session';
const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16
    ? process.env.SESSION_SECRET
    : crypto.randomBytes(32).toString('hex');

function signPlayerId(playerId: string): string {
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(playerId)
    .digest('base64url');
  return `${playerId}.${sig}`;
}

function verifyToken(token: string | undefined): string | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [playerId, sig] = parts;
  if (!playerId || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(playerId)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;
  return playerId;
}

function parseCookieValue(
  cookieHeader: string | undefined,
  name: string
): string | undefined {
  if (!cookieHeader) return undefined;
  const parts = cookieHeader.split(';');
  for (const part of parts) {
    const [k, ...rest] = part.trim().split('=');
    if (k === name) {
      return decodeURIComponent(rest.join('='));
    }
  }
  return undefined;
}

function setSessionCookie(req: Request, res: Response, token: string): void {
  const isHttps =
    req.secure || req.headers['x-forwarded-proto'] === 'https';
  const attrs = [
    `${SESSION_COOKIE}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'Max-Age=2592000',
  ];
  if (isHttps) {
    attrs.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    attrs.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', attrs.join('; '));
}

interface AuthedRequest extends Request {
  playerId?: string;
  sessionToken?: string;
  redditHandle?: string | null;
  identitySource?: 'guest-session' | 'reddit-devvit';
}

export interface ApiRouterOptions {
  getDevvitContext?: (
    req: Request
  ) => Promise<DevvitIdentityContext | undefined> | DevvitIdentityContext | undefined;
}

export function createApiRouter(
  engine: GameEngine,
  options?: ApiRouterOptions
): express.Router {
  const router = express.Router();

  const resolveIdentity = async (
    req: AuthedRequest,
    res: Response,
    next: NextFunction
  ) => {
    try {
      // 1. Check Reddit Devvit identity if running inside Devvit Web context
      const devvitCtx = options?.getDevvitContext
        ? await options.getDevvitContext(req)
        : undefined;
      const devvitIdentity = await resolveDevvitIdentity(req, devvitCtx);
      if (devvitIdentity) {
        req.playerId = devvitIdentity.playerId;
        req.redditHandle = devvitIdentity.redditHandle;
        req.identitySource = 'reddit-devvit';
        return next();
      }

      // 2. Check Authorization Bearer header or HttpOnly session cookie
      const authHeader = req.headers.authorization;
      const bearerToken =
        authHeader && authHeader.startsWith('Bearer ')
          ? authHeader.slice(7).trim()
          : undefined;
      const cookieToken = parseCookieValue(req.headers.cookie, SESSION_COOKIE);

      const verifiedId = verifyToken(bearerToken) ?? verifyToken(cookieToken);

      if (verifiedId) {
        req.playerId = verifiedId;
        req.sessionToken = bearerToken ?? cookieToken;
        req.identitySource = 'guest-session';
        return next();
      }

      return next();
    } catch (err) {
      return next(err);
    }
  };

  const requirePlayer = (
    req: AuthedRequest,
    res: Response,
    next: NextFunction
  ) => {
    if (!req.playerId) {
      res.status(401).json({
        error: 'Active operative session required. Initialize via /api/session.',
      });
      return;
    }

    // Verify Origin matches Host when relying solely on cookies for mutations
    if (
      req.identitySource === 'guest-session' &&
      ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method) &&
      !req.headers.authorization &&
      req.headers.origin
    ) {
      const rawHost = req.headers['x-forwarded-host'] ?? req.headers.host;
      const host = Array.isArray(rawHost)
        ? rawHost[0]
        : rawHost?.split(',')[0]?.trim();
      try {
        const originHost = new URL(req.headers.origin).host;
        if (host && originHost !== host) {
          res.status(403).json({ error: 'Cross-origin mutation rejected.' });
          return;
        }
      } catch {
        res.status(403).json({ error: 'Invalid origin header.' });
        return;
      }
    }

    next();
  };

  router.use(resolveIdentity);

  router.get('/health', (_req, res) => {
    res.json({ ok: true, service: 'signal-lost-api' });
  });

  router.get('/session', async (req: AuthedRequest, res: Response, next) => {
    try {
      let playerId = req.playerId;
      let token = req.sessionToken;

      if (!playerId) {
        playerId = `op_${crypto.randomBytes(8).toString('hex')}`;
        token = signPlayerId(playerId);
        setSessionCookie(req, res, token);
      } else if (!token && req.identitySource === 'guest-session') {
        token = signPlayerId(playerId);
        setSessionCookie(req, res, token);
      }

      const profile = await engine.getOrCreatePlayer(
        playerId,
        req.redditHandle ?? null,
        req.identitySource ?? 'guest-session'
      );

      res.json({
        token: token ?? null,
        profile,
      });
    } catch (err) {
      next(err);
    }
  });

  router.get(
    '/mission/today',
    requirePlayer,
    async (req: AuthedRequest, res: Response, next) => {
      try {
        const data = await engine.getTodayMissionPayload(req.playerId!);
        res.json(data);
      } catch (err) {
        next(err);
      }
    }
  );

  router.post(
    '/mission/start',
    requirePlayer,
    async (req: AuthedRequest, res: Response, next) => {
      try {
        const session = await engine.startMission(req.playerId!);
        res.json({ session });
      } catch (err) {
        next(err);
      }
    }
  );

  router.post(
    '/mission/retry',
    requirePlayer,
    async (req: AuthedRequest, res: Response, next) => {
      try {
        const result = await engine.retryMission(req.playerId!);
        if (!result.allowed) {
          res.status(409).json(result);
          return;
        }
        res.json(result);
      } catch (err) {
        next(err);
      }
    }
  );

  router.post(
    '/mission/stage1',
    requirePlayer,
    async (req: AuthedRequest, res: Response, next) => {
      try {
        const { optionId } = req.body as { optionId?: unknown };
        if (typeof optionId !== 'string' || optionId.trim().length === 0) {
          res.status(400).json({ error: 'Valid optionId is required.' });
          return;
        }
        const result = await engine.submitStage1(
          req.playerId!,
          optionId.trim()
        );
        res.json(result);
      } catch (err) {
        next(err);
      }
    }
  );

  router.post(
    '/mission/stage2/hint',
    requirePlayer,
    async (req: AuthedRequest, res: Response, next) => {
      try {
        const result = await engine.unlockStage2Hint(req.playerId!);
        res.json(result);
      } catch (err) {
        next(err);
      }
    }
  );

  router.post(
    '/mission/stage2',
    requirePlayer,
    async (req: AuthedRequest, res: Response, next) => {
      try {
        const { method, decodedText } = req.body as {
          method?: unknown;
          decodedText?: unknown;
        };
        const validMethods: CipherMethod[] = [
          'Caesar',
          'Atbash',
          'Binary',
          'Morse',
          'Substitution',
        ];
        if (
          typeof method !== 'string' ||
          !validMethods.includes(method as CipherMethod)
        ) {
          res.status(400).json({ error: 'Valid cipher method is required.' });
          return;
        }
        if (typeof decodedText !== 'string' || decodedText.trim().length === 0) {
          res.status(400).json({ error: 'Decoded message cannot be empty.' });
          return;
        }
        const result = await engine.submitStage2(
          req.playerId!,
          method as CipherMethod,
          decodedText
        );
        res.json(result);
      } catch (err) {
        next(err);
      }
    }
  );

  router.post(
    '/mission/stage3',
    requirePlayer,
    async (req: AuthedRequest, res: Response, next) => {
      try {
        const { answer } = req.body as { answer?: unknown };
        if (typeof answer !== 'string' || answer.trim().length === 0) {
          res.status(400).json({ error: 'Extraction answer cannot be empty.' });
          return;
        }
        const result = await engine.submitStage3(req.playerId!, answer);
        res.json(result);
      } catch (err) {
        next(err);
      }
    }
  );

  router.get(
    '/profile',
    requirePlayer,
    async (req: AuthedRequest, res: Response, next) => {
      try {
        const profile = await engine.getOrCreatePlayer(
          req.playerId!,
          req.redditHandle ?? null,
          req.identitySource ?? 'guest-session'
        );
        res.json({ profile });
      } catch (err) {
        next(err);
      }
    }
  );

  router.patch(
    '/profile/callsign',
    requirePlayer,
    async (req: AuthedRequest, res: Response, next) => {
      try {
        const { callsign } = req.body as { callsign?: unknown };
        if (typeof callsign !== 'string') {
          res.status(400).json({ error: 'Callsign must be a string.' });
          return;
        }
        const result = await engine.updateCallsign(req.playerId!, callsign);
        if (!result.ok) {
          res.status(400).json({ error: result.message });
          return;
        }
        res.json(result);
      } catch (err) {
        next(err);
      }
    }
  );

  router.get(
    '/achievements',
    requirePlayer,
    async (req: AuthedRequest, res: Response, next) => {
      try {
        const profile = await engine.getOrCreatePlayer(req.playerId!);
        res.json({
          catalog: engine.getAllAchievements(),
          unlocked: profile.achievements,
        });
      } catch (err) {
        next(err);
      }
    }
  );

  router.get(
    '/leaderboard',
    requirePlayer,
    async (req: AuthedRequest, res: Response, next) => {
      try {
        const periodParam = String(req.query.period ?? 'daily');
        const period: LeaderboardPeriod =
          periodParam === 'weekly' || periodParam === 'alltime'
            ? periodParam
            : 'daily';
        const data = await engine.getLeaderboard(period, req.playerId!);
        res.json(data);
      } catch (err) {
        next(err);
      }
    }
  );

  return router;
}
