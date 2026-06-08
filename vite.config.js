import { defineConfig } from "vite";

export default defineConfig({
  root: ".",
  build: {
    outDir: "dist",
    emptyOutDir: true,
    rollupOptions: {
      input: "/index.html",
    },
  },
  test: {
    include: ["tests/**/*.test.ts"],
  },
});
