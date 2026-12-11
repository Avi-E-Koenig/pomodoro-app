import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import path from 'node:path';

export default defineConfig({
  plugins: [react()],
  resolve: { alias: { '@': path.resolve(import.meta.dirname) } },
  test: {
    include: ['**/*.test.{ts,tsx}'],
    exclude: ['node_modules', '.next', 'out'],
    // Logic tests run in Node; component tests (*.test.tsx) in jsdom
    environment: 'node',
    setupFiles: ['./test/setup.ts'],
  },
});
