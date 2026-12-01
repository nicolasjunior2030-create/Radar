// Build de produção: um único JS minificado + HTML com CSS embutido em dist/.
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync, cpSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
rmSync(dist, { recursive: true, force: true });
mkdirSync(dist, { recursive: true });

await build({
  entryPoints: [join(root, 'js/main.js')],
  bundle: true,
  format: 'esm',
  minify: true,
  splitting: false,
  target: 'es2020',
  outfile: join(dist, 'game.js'),
  alias: { three: join(root, 'vendor/three.min.js') },
  legalComments: 'none',
  logLevel: 'info',
});

const fonts = readFileSync(join(root, 'css/fonts.css'), 'utf8').replaceAll('../assets/fonts/', 'assets/fonts/');
const style = readFileSync(join(root, 'css/style.css'), 'utf8');
let html = readFileSync(join(root, 'index.html'), 'utf8');
html = html
  .replace('<link rel="stylesheet" href="css/fonts.css">', `<style>${fonts}</style>`)
  .replace('<link rel="stylesheet" href="css/style.css">', `<style>${style}</style>`)
  .replace(/<script type="importmap">[\s\S]*?<\/script>\n?/, '')
  .replace('<script type="module" src="js/main.js"></script>', '<script type="module" src="game.js"></script>');
writeFileSync(join(dist, 'index.html'), html);
cpSync(join(root, 'assets'), join(dist, 'assets'), { recursive: true });
cpSync(join(root, 'manifest.webmanifest'), join(dist, 'manifest.webmanifest'));
// modelo em base64 para hospedagens que não servem arquivos .glb
const glb = readFileSync(join(root, 'assets/models/player.glb')).toString('base64');
writeFileSync(join(dist, 'player-data.js'), `window.__PLAYER_GLB_B64=${JSON.stringify(glb)};\n`);
console.log('dist/ pronto');
