import type { Request } from 'express';

export interface ResolvedIdentity {
  playerId: string;
  redditHandle: string | null;
  identitySource: 'guest-session' | 'reddit-devvit';
}

/**
 * Official Devvit Web integration interface:
 * Inside a Devvit Web server handler (`@devvit/web/server`), `context.userId`
 * and `await reddit.getCurrentUsername()` provide the authenticated Reddit user.
 */
export interface DevvitIdentityContext {
  userId?: string;
  getCurrentUsername?: () => Promise<string | undefined>;
}

/**
 * Resolves a Reddit Devvit user identity if running inside a Devvit server
 * context, or returns null when running in standalone/AI Studio preview mode.
 */
export async function resolveDevvitIdentity(
  _req: Request,
  devvitCtx?: DevvitIdentityContext
): Promise<ResolvedIdentity | null> {
  if (!devvitCtx?.userId) {
    return null;
  }
  const username = devvitCtx.getCurrentUsername
    ? await devvitCtx.getCurrentUsername()
    : undefined;

  return {
    playerId: `reddit_${devvitCtx.userId}`,
    redditHandle: username ?? null,
    identitySource: 'reddit-devvit',
  };
}
