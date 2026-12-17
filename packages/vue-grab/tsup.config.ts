import { defineConfig, type Options } from "tsup";

const DEFAULT_OPTIONS: Options = {
  clean: true,
  dts: false,
  entry: [],
  format: [],
  minify: false,
  outDir: "./dist",
  platform: "browser",
  sourcemap: false,
  splitting: false,
  target: "esnext",
  treeshake: true,
};

export default defineConfig([
  {
    ...DEFAULT_OPTIONS,
    entry: {
      index: "./src/index.ts",
      vite: "./src/vite.ts"
    },
    format: ["cjs", "esm"],
    dts: true,
    outDir: "./dist",
    platform: "node" // Vite plugin needs Node platform
  },
]);
