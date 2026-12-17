import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
    coverage: {
      provider: "v8",
      reporter: ["text", "json", "html"],
      exclude: ["**/*.test.ts", "**/__tests__/**", "**/vitest.config.ts", "prisma/**"],
    },
    setupFiles: ["./src/__tests__/setup.ts"],
  },
});