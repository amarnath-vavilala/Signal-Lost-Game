import {
  context,
  createServer,
  getServerPort,
  reddit,
  redis,
} from '@devvit/web/server';
import type { MenuItemRequest, UiResponse } from '@devvit/web/shared';
import express from 'express';
import { getDailyMission, getUtcDateString } from '../data/missions.js';
import { createApiRouter } from '../routes/api.js';
import { GameEngine } from '../services/gameEngine.js';
import { DevvitRedisStorageAdapter } from './DevvitRedisStorageAdapter.js';

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '64kb' }));
app.use(express.urlencoded({ extended: false }));

const storage = new DevvitRedisStorageAdapter(redis);
const engine = new GameEngine(storage);

app.use(
  '/api',
  createApiRouter(engine, {
    getDevvitContext: () => ({
      userId: context.userId,
      getCurrentUsername: async () =>
        context.username ?? (await reddit.getCurrentUsername()),
    }),
  })
);

app.post<string, never, UiResponse, MenuItemRequest>(
  '/internal/menu/post-create',
  async (_req, res) => {
    const { subredditName } = context;

    if (!subredditName) {
      res.status(400).json({
        showToast:
          'Subreddit context is required to create a SIGNAL LOST custom post.',
      });
      return;
    }

    try {
      const utcDate = getUtcDateString();
      const mission = getDailyMission(utcDate);

      const post = await reddit.submitCustomPost({
        subredditName,
        title: `SIGNAL LOST – THE DAILY DECODE | ${mission.codename} (${utcDate})`,
        entry: 'default',
        textFallback: {
          text: `SIGNAL LOST – THE DAILY DECODE (${utcDate})\n\nMission ${mission.missionNumber}: ${mission.title} [${mission.difficulty}]\nSector: ${mission.sector}\n\nOne Signal. One Mystery. Decode the Unknown. Open this interactive post on Reddit desktop or the official Reddit mobile app to play today's transmission.`,
        },
      });

      res.json({
        showToast: {
          text: `SIGNAL LOST custom post created (${post.id}).`,
          appearance: 'success',
        },
        navigateTo: post.url,
      });
    } catch (err) {
      console.error('Failed to submit SIGNAL LOST custom post:', err);
      res.status(500).json({
        showToast:
          'Failed to create SIGNAL LOST custom post. Please try again.',
      });
    }
  }
);

const port = getServerPort();
const server = createServer(app);

server.on('error', (err) => {
  console.error('Devvit server error:', err);
});

server.listen(port, () => {
  console.log(`Signal Lost Devvit Web server listening on port ${port}`);
});
