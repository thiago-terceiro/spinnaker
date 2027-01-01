import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

function normalizeBasePath(rawBase?: string): string {
  const trimmed = rawBase?.trim();
  if (!trimmed || trimmed === '/') {
    return '/';
  }
  const stripped = trimmed.replace(/^\/+|\/+$/g, '');
  return stripped ? `/${stripped}/` : '/';
}

export default defineConfig({
  base: normalizeBasePath(process.env.VITE_BASE_PATH),
  plugins: [react()],
  server: {
    strictPort: false,
  },
});
