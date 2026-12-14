import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

function devApiPlugin() {
  return {
    name: 'jcma-dev-api',
    configureServer(server) {
      const envLocal = path.resolve(process.cwd(), '.env.local');
      if (fs.existsSync(envLocal) && typeof process.loadEnvFile === 'function') {
        try {
          process.loadEnvFile(envLocal);
        } catch {
          // ignore if already loaded or unreadable
        }
      }

      server.middlewares.use('/api/members', async (req, res) => {
        try {
          const url = new URL(req.url || '/', 'http://localhost');
          const query = Object.fromEntries(url.searchParams.entries());

          let rawBody = '';
          if (req.method === 'POST') {
            rawBody = await new Promise((resolve) => {
              let data = '';
              req.on('data', (chunk) => {
                data += chunk;
              });
              req.on('end', () => resolve(data));
            });
          }

          const { default: handler } = await import('./api/members.js');
          const mockReq = {
            method: req.method,
            query,
            body: rawBody,
          };
          const mockRes = {
            statusCode: 200,
            status(code) {
              this.statusCode = code;
              return this;
            },
            json(payload) {
              res.statusCode = this.statusCode;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify(payload));
              return this;
            },
          };

          await handler(mockReq, mockRes);
        } catch (err) {
          res.statusCode = 200;
          res.setHeader('Content-Type', 'application/json');
          res.end(
            JSON.stringify({
              configured: false,
              mode: 'indexeddb',
              fallbackReason: err?.message || 'Dev middleware fallback',
            })
          );
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), devApiPlugin()],
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
});
