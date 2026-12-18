// Downloads the public faculty page and its three publication lists (year=All) into tools/raw/.
import { writeFile, mkdir } from 'node:fs/promises';

const BASE = 'https://ec.nits.ac.in';
const out = new URL('./raw/', import.meta.url);
await mkdir(out, { recursive: true });

const page = await (await fetch(`${BASE}/faculties/wasim-arif`)).text();
await writeFile(new URL('page.html', out), page);

const val = (id) => (page.match(new RegExp(`id="${id}"[^>]*value="([^"]*)"`)) || page.match(new RegExp(`value="([^"]*)"[^>]*id="${id}"`)) || [])[1] ?? '';
const userId = val('user_id');
console.log('user_id', userId);

for (const n of [1, 2, 4]) {
  const q = new URLSearchParams({ year: 'All', type_of_book: val('type_of_book' + n), type: val('type' + n), publishIn: val('publishIn' + n), user_id: userId });
  console.log(n, q.toString());
  const r = await fetch(`${BASE}/journal/search/ajax?${q}`, { headers: { 'X-Requested-With': 'XMLHttpRequest' } });
  await writeFile(new URL(`pubs${n}.json`, out), await r.text());
}
console.log('done');
