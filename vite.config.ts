import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { defineConfig } from 'vite';

function collectRelativeFiles(rootDir: string, currentDir = rootDir): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(currentDir, { withFileTypes: true })) {
    const full = path.join(currentDir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectRelativeFiles(rootDir, full));
    } else if (entry.isFile()) {
      const rel = path.relative(rootDir, full).split(path.sep).join('/');
      if (rel !== 'sw.js') {
        results.push('./' + rel);
      }
    }
  }
  return results;
}

export default defineConfig(() => {
  return {
    base: './',
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'pwa-precache-injector',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) return;
          const distDir = path.resolve(import.meta.dirname, 'dist');
          const swPath = path.join(distDir, 'sw.js');
          if (!fs.existsSync(distDir) || !fs.existsSync(swPath)) return;

          const files = ['./', ...collectRelativeFiles(distDir)];
          const hash = crypto
            .createHash('sha256')
            .update(files.sort().join('|'))
            .digest('hex')
            .slice(0, 10);
          const cacheName = `vector-clash-${hash}`;
          const rawSw = fs.readFileSync(swPath, 'utf8');
          const nextSw = rawSw
            .replace('__CACHE_NAME__', cacheName)
            .replace('__PRECACHE_ASSETS__', JSON.stringify(files, null, 2));
          fs.writeFileSync(swPath, nextSw, 'utf8');
        },
      },
    ],
    build: {
      chunkSizeWarningLimit: 750,
      rollupOptions: {
        output: {
          manualChunks(id: string) {
            if (id.includes('node_modules/three')) return 'three-vendor';
            if (
              id.includes('node_modules/react/') ||
              id.includes('node_modules/react-dom/') ||
              id.includes('node_modules/scheduler/')
            ) {
              return 'react-vendor';
            }
            if (id.includes('node_modules/lucide-react')) return 'icons-vendor';
            return undefined;
          },
        },
      },
    },
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
  };
});
