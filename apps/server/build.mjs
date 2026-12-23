import { build } from "esbuild";
// Bundles our own TypeScript (including @p1/shared). npm packages stay external and load from node_modules.
await build({
  entryPoints: ["src/index.ts"], outfile: "dist/index.js", bundle: true, platform: "node", target: "node22", format: "esm", sourcemap: true,
  plugins: [{ name: "externals", setup(b) { b.onResolve({ filter: /^[^./]/ }, (a) => (a.kind === "entry-point" || a.path.startsWith("@p1/") || /^[A-Za-z]:/.test(a.path) ? null : { path: a.path, external: true })); } }],
});
console.log("server bundled to dist/index.js");
