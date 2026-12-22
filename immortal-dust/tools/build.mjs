// Puts src/ into one self-contained index.html: code, styles, fonts and point clouds.
import { build } from 'esbuild';
import { readFileSync as read, writeFileSync } from 'node:fs';

const b64 = f => read(`src/assets/${f}`).toString('base64');
const face = (name, file, range = '', weight = 400) => `@font-face{font-family:"${name}";src:url(data:font/woff2;base64,${b64(file)}) format("woff2");font-weight:${weight};font-display:swap${range && `;unicode-range:${range}`}}`;
const AR = 'U+0600-06FF,U+200C-200F,U+FE70-FEFF';
const fonts = [
  face('Rakkas', 'rakkas-l.woff2'), face('Rakkas', 'rakkas-a.woff2', AR),
  face('Readex Pro', 'readex-l.woff2', '', '160 700'), face('Readex Pro', 'readex-a.woff2', AR, '160 700'),
  face('Hanzi', 'hanzi.woff2'),
].join('\n');

const js = await build({ entryPoints: ['src/main.js'], bundle: true, write: false, format: 'esm', target: ['es2022', 'safari16'], charset: 'utf8', loader: { '.bin': 'binary' }, legalComments: 'none' });
const code = js.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const html = read('src/index.html', 'utf8')
  .replace('/*{{style}}*/', () => fonts + '\n' + read('src/style.css', 'utf8'))
  .replace('/*{{script}}*/', () => code);
writeFileSync('index.html', html);
console.log(`index.html ${(html.length / 1024).toFixed(0)} KB`);
