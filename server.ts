import express from 'express';
import type { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { setupBputRoutes } from './src/server/bputService.ts';
import { injectCanonicalMeta, resolvePublicOrigin, setupSeoRoutes } from './src/server/seoRoutes.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

app.set('trust proxy', 1);
app.use(express.json());

// Basic SEO & security response headers
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Mount dynamic SEO endpoints before static/Vite middleware
setupSeoRoutes(app);

// Mount the hardened BPUT gateway routes
setupBputRoutes(app);

// Configure Vite in dev mode or static files in production
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    const indexHtmlPath = path.resolve(distDir, 'index.html');
    const cachedIndexHtml = fs.existsSync(indexHtmlPath)
      ? fs.readFileSync(indexHtmlPath, 'utf-8')
      : '';

    app.use(
      express.static(distDir, {
        index: false,
      })
    );

    app.get('*', (req: Request, res: Response) => {
      if (cachedIndexHtml) {
        const origin = resolvePublicOrigin(req);
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.send(injectCanonicalMeta(cachedIndexHtml, origin));
      } else {
        res.sendFile(indexHtmlPath);
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`BPUT Results App server running at http://0.0.0.0:${PORT}`);
  });
}

startServer();

export default app;
