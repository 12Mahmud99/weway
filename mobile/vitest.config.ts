import { defineConfig } from "vitest/config";
import path from "path";

export default defineConfig({
  test: {
    environment: "jsdom",
    include: ["src/**/*.test.ts"],
    globals: true,
    alias: {
      "../services/api": path.resolve(__dirname, "src/__mocks__/services/api.ts"),
    },
  },
});