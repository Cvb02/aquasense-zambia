import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'node:path';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@core': path.resolve(__dirname, 'supabase/functions/_shared/core.ts') } },
  server: { fs: { allow: ['.'] } },
  build: { chunkSizeWarningLimit: 900 },
});
