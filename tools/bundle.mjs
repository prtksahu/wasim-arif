// Packs the site into one HTML file that opens anywhere (styles, scripts and images inlined).
// Lenis and the Google fonts still load from their CDNs.
// Usage: node tools/bundle.mjs  ->  build/wasim-arif-site.html
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, p), 'utf8');
const js = (p) => read(p).replace(/<\/script/gi, '<\\/script');
const jpg = 'data:image/jpeg;base64,' + readFileSync(join(root, 'media/wasim-arif-900.jpg')).toString('base64');

let html = read('index.html');
const swap = (from, to) => {
  if (!html.includes(from)) throw new Error('not found in index.html: ' + from);
  html = html.replace(from, () => to);
};

swap('<link rel="stylesheet" href="styles.css">', `<style>\n${read('styles.css')}\n</style>`);
swap('<script src="logo-data.js" defer></script>', `<script>\n${js('logo-data.js')}\n</script>`);
swap('<script src="data.js" defer></script>', `<script>\n${js('data.js')}\n</script>`);
swap('<script src="app.js" defer></script>', `<script>\n${js('app.js')}\n</script>`);
swap('<img src="media/wasim-arif-900.jpg"', `<img src="${jpg}"`);
html = html.replace('<meta property="og:image" content="media/wasim-arif-900.jpg">\n', '');

mkdirSync(join(root, 'build'), { recursive: true });
const out = join(root, 'build', 'wasim-arif-site.html');
writeFileSync(out, html);
console.log(out, (html.length / 1024).toFixed(0) + ' KB');
