import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const API_ROUTES = {
  '/api/members': './api/members.js',
  '/api/auth': './api/auth.js',
  '/api/admins': './api/admins.js',
  '/api/requests': './api/requests.js',
};

function devApiPlugin() {
  return {
    name: 'jcma-dev-api',
    configureServer(server) {
      for (const envFile of ['.env', '.env.local']) {
        const envPath = path.resolve(process.cwd(), envFile);
        if (fs.existsSync(envPath) && typeof process.loadEnvFile === 'function') {
          try {
            process.loadEnvFile(envPath);
          } catch {
            // ignore if already loaded or unreadable
          }
        }
      }

      server.middlewares.use(async (req, res, next) => {
        const pathname = (req.url || '/').split('?')[0];
        const handlerPath = API_ROUTES[pathname];
        if (!handlerPath) return next();

        try {
          const url = new URL(req.url || '/', 'http://localhost');
          const query = Object.fromEntries(url.searchParams.entries());

          let rawBody = '';
          if (req.method && !['GET', 'HEAD'].includes(req.method)) {
            rawBody = await new Promise((resolve) => {
              let data = '';
              req.on('data', (chunk) => {
                data += chunk;
              });
              req.on('end', () => resolve(data));
            });
          }

          const { default: handler } = await import(handlerPath);
          const mockReq = {
            method: req.method,
            headers: req.headers,
            query,
            body: rawBody,
          };
          const mockRes = {
            statusCode: 200,
            setHeader(name, value) {
              res.setHeader(name, value);
              return this;
            },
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
          if (pathname === '/api/members' && req.method === 'GET') {
            res.statusCode = 200;
            res.setHeader('Content-Type', 'application/json');
            res.end(
              JSON.stringify({
                configured: false,
                mode: 'indexeddb',
                fallbackReason: err?.message || 'Dev middleware fallback',
              })
            );
            return;
          }
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: err?.message || 'Dev API error' }));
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
