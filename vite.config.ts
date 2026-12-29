import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import pkg from './package.json' with { type: 'json' };

interface MockRes {
  statusCode: number;
  setHeader(name: string, value: string): void;
  end(body: string): void;
}
type Middlewares = { use(path: string, fn: (req: unknown, res: MockRes) => void): void };

// Trên máy local không có header Geo-IP của Vercel/Cloudflare: trả 200 để console sạch.
function mockGeo(): Plugin {
  const mount = (middlewares: Middlewares) =>
    middlewares.use('/api/geo', (_req, res) => {
      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Cache-Control', 'no-store');
      res.end(JSON.stringify({ country: null, source: 'local' }));
    });
  return {
    name: 'oakcrown-mock-geo',
    configureServer: (server) => void mount(server.middlewares as unknown as Middlewares),
    configurePreviewServer: (server) => void mount(server.middlewares as unknown as Middlewares),
  };
}

export default defineConfig({
  base: './',
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  plugins: [react(), mockGeo()],
  build: {
    outDir: 'dist',
    chunkSizeWarningLimit: 900,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'three', test: /node_modules[\\/]three[\\/]/, priority: 2 },
            { name: 'react', test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/, priority: 1 },
          ],
        },
      },
    },
  },
});
