import dotenv from 'dotenv';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { createApiRouter } from './server/routes/api.js';
import { GameEngine } from './server/services/gameEngine.js';
import { FileStorageAdapter } from './server/storage/FileStorageAdapter.js';

dotenv.config();

async function bootstrap() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '64kb' }));

  const storage = new FileStorageAdapter();
  const engine = new GameEngine(storage);

  app.use('/api', createApiRouter(engine));

  const isProd = process.env.NODE_ENV === 'production';
  const distDir = path.resolve(process.cwd(), 'dist/client');

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT ?? 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`Signal Lost command server listening on port ${port}`);
  });
}

bootstrap().catch((err) => {
  console.error('Failed to start Signal Lost server:', err);
  process.exit(1);
});
