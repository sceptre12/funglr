import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: {
      '@test/ng': fileURLToPath(new URL('./test/helpers/ng.js', import.meta.url)),
    },
  },
  test: {
    environment: 'jsdom',
    include: ['app/**/*.spec.js', 'test/**/*.spec.js'],
  },
});
