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
  logLevel: 'info',
});
