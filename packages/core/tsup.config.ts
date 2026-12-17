import { defineConfig } from "tsup";

export default defineConfig({
  entry: [
    "src/index.ts",
    "src/schemas/index.ts",
    "src/errors/index.ts",
    "src/auth/index.ts",
  ],
  format: ["esm", "cjs"],
  dts: true,
  splitting: false,
  sourcemap: true,
  clean: true,
  treeshake: true,
  external: ["zod"],
  banner: {
    js: '"use strict";',
  },
});