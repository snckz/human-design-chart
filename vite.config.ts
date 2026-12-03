/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';

// Relative Pfade: läuft unter GitHub Pages (/human-design-chart/) und lokal gleichermaßen.
export default defineConfig({
  base: process.env.BASE_PATH || './',
  plugins: [preact()],
  build: { target: 'es2020', sourcemap: false, chunkSizeWarningLimit: 700 },
  test: { environment: 'node', include: ['tests/**/*.test.ts'] },
});
