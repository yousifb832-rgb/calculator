// Bundles src/main.js and its imports (three.js, Lenis) into app.js.
import { build } from 'esbuild';

await build({
  entryPoints: ['src/main.js'],
  outfile: 'app.js',
  bundle: true,
  minify: true,
  format: 'esm',
  target: ['es2020', 'safari15'],
  legalComments: 'eof',
  banner: { js: '/*! Includes three.js (MIT, Copyright 2010-2026 Three.js Authors) and Lenis (MIT, Copyright 2024 darkroom.engineering). */' },
  logLevel: 'info',
});
