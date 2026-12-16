import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: [
      'tests/**/*.test.{js,jsx}',
      'packages/**/tests/**/*.test.{js,jsx}',
      'services/**/tests/**/*.test.{js,jsx}',
      'apps/**/tests/**/*.test.{js,jsx}',
    ],
  },
});
