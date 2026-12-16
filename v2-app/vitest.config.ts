import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: { include: ['tests/core/**/*.test.ts', 'tests/sim/**/*.test.ts', 'tests/ui/**/*.test.{ts,tsx}', 'tests/fx/**/*.test.ts'] },
});
