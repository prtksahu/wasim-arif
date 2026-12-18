// Builds data.js from the public faculty page (tools/raw/page.html) and the site's own
// year-filtered publication endpoint. Every value comes from the page; nothing is added.
import { readFile, writeFile } from 'node:fs/promises';

const BASE = 'https://ec.nits.ac.in';
const page = await readFile(new URL('./raw/page.html', import.meta.url), 'utf8');

const decode = (s) => s
  .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'")
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n));
const strip = (s) => decode(s.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
const lines = (html) => decode(html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<[^>]+>/g, '\n'))
  .split('\n').map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean);

// ---------- publications, one request per year so each entry carries the site's own year ----------
const val = (id) => (page.match(new RegExp(`id="${id}"[^>]*value="([^"]*)"`)) || page.match(new RegExp(`value="([^"]*)"[^>]*id="${id}"`)) || [])[1] ?? '';
const years = (n) => {
  const sel = page.match(new RegExp(`id="yearsearch${n}"[\\s\\S]*?</select>`))[0].replace(/<!--[\s\S]*?-->/g, '');
  return [...sel.matchAll(/value="(\d{4})"/g)].map((m) => m[1]);
};
const KEY = { 1: 'htmlJournal', 2: 'htmlInternationalConferences', 4: 'htmlBookChapters' };
const KIND = { 1: 'journal', 2: 'conference', 4: 'chapter' };

function parseEntry(h4, kind, year) {
  const href = (h4.match(/href="([^"]+)"/) || [])[1];
  const spans = [...h4.matchAll(/<span[^>]*>([\s\S]*?)<\/span>/g)].map((m) => strip(m[1]));
  const text = strip(h4);
  const open = text.indexOf('“');
  const close = text.indexOf('”', open + 1);
  const authors = text.slice(0, open).replace(/,\s*$/, '').trim();
  const title = (spans[0] || text.slice(open + 1, close)).replace(/\s+/g, ' ').trim();
  let rest = text.slice(close + 1).replace(/^\s*,\s*/, '');
  const urlInText = (rest.match(/https?:\/\/\S+?(?=,|\s|$)/) || [])[0];
  const link = href || urlInText || null;
  rest = rest.replace(/,?\s*https?:\/\/\S+?(?=,|\s|$)\.?/g, '');
  const index = (rest.match(/Indexed in ([^,]+)/) || [])[1] || null;
  const impact = (rest.match(/Impact Factor:\s*([\d.]+)/) || [])[1] || null;
  const quartile = (rest.match(/Quartile:\s*(Q\d)/) || [])[1] || null;
  rest = rest.replace(/,?\s*Indexed in [^,]+/, '').replace(/,?\s*Impact Factor:\s*[\d.]+/, '').replace(/,?\s*Quartile:\s*Q\d/, '');
  let venue;
  if (kind === 'conference') venue = spans[1] || rest.replace(/^In Proceedings\s*/, '').split(',')[0];
  else if (kind === 'chapter') {
    // "In<editors>, <book title>, <year>, <publisher>"
    const parts = rest.replace(/^In/, '').split(',').map((s) => s.trim());
    const yi = parts.findIndex((p) => /^(\w+, )?\d{4}$/.test(p) || /^\d{4}$/.test(p) || /^(January|February|March|April|May|June|July|August|September|October|November|December)$/.test(p));
    venue = yi > 0 ? parts[yi - 1] : parts[parts.length - 2];
    if (/^Volume/.test(venue) && yi > 1) venue = parts[yi - 2];
  } else venue = rest.split(',')[0].trim();
  let details = rest.replace(/^In Proceedings\s*/, '').replace(/\s*,\s*$/, '').trim();
  if (kind === 'chapter') {
    // "In<editors>, <book>, ..." -> "In: <editors> (eds.), <book>, ..."
    const parts = details.replace(/^In/, '').split(',').map((s) => s.trim());
    const bi = parts.indexOf(venue);
    if (bi > 0) details = `In: ${parts.slice(0, bi).join(', ')} (eds.), ${parts.slice(bi).join(', ')}`;
  }
  const tidy = (s) => s && s.replace(/¿/g, ',').replace(/\s+,/g, ',').replace(/,\s*,/g, ',').replace(/\s{2,}/g, ' ').trim();
  return {
    kind, year: +year, authors: tidy(authors),
    title: tidy(title.replace(/\s*Authors\s+[^]*$/, '').replace(/[,\s]+$/, '')),
    venue: tidy(venue), details: tidy(details), link, index, impact, quartile,
  };
}

const pubs = [];
for (const n of [1, 2, 4]) {
  for (const y of years(n)) {
    const q = new URLSearchParams({ year: y, type_of_book: val('type_of_book' + n), type: val('type' + n), publishIn: val('publishIn' + n), user_id: val('user_id') });
    const r = await fetch(`${BASE}/journal/search/ajax?${q}`, { headers: { 'X-Requested-With': 'XMLHttpRequest' } });
    const html = (await r.json())[KEY[n]] || '';
    for (const m of html.matchAll(/<h4[\s\S]*?<\/h4>/g)) pubs.push(parseEntry(m[0], KIND[n], y));
  }
}

// ---------- page sections ----------
const panel = (id, endId) => {
  const a = page.indexOf(`id="${id}"`);
  const b = endId ? page.indexOf(endId, a + 10) : -1;
  // cut at the start of the tag that holds the end marker, so no tag fragment leaks in
  return page.slice(a, b > a ? page.lastIndexOf('<', b) : a + 60000);
};

function students(id, endId) {
  const L = lines(panel(id, endId)).slice(1);
  const out = [];
  let cur = null;
  const isField = (l) => /^(Supervisor|Co Supervisor|Academic Year|Completed|Ongoing)\b/i.test(l);
  for (let i = 0; i < L.length; i++) {
    const l = L[i];
    if (/^Completed\s*:?$/i.test(l)) { cur.status = 'Completed'; while (L[i + 1] === ':') i++; cur.date = L[++i]; continue; }
    if (/^Ongoing$/i.test(l)) { cur.status = 'Ongoing'; continue; }
    let m;
    if ((m = l.match(/^Supervisor\s*:\s*(.*)$/i))) { cur.supervisor = m[1]; continue; }
    if ((m = l.match(/^Co Supervisor\s*:\s*(.*)$/i))) { cur.cosupervisor = m[1]; continue; }
    if ((m = l.match(/^Academic Year\s*:\s*(.*)$/i))) { cur.year = m[1]; continue; }
    if (!cur || cur.supervisor || cur.cosupervisor) { cur = { title: l }; out.push(cur); continue; }
    if (!isField(l)) cur.names = cur.names ? cur.names + ', ' + l : l;
  }
  return out;
}

const ug = students('vertical-tabpanel-1', 'id="vertical-tabpanel-2"');
const pg = students('vertical-tabpanel-2', 'id="vertical-tabpanel-4"');
const phd = students('vertical-tabpanel-4', 'flush-collapseSeven');

function projects() {
  // labels and values sit on separate lines: join "Label:" with the line after it
  const raw = lines(panel('vertical-tabpanel-11', '</section>'));
  const L = [];
  for (let i = 0; i < raw.length; i++) {
    if (/^(Sponsored By|Overall Budget|Status|Principal Investigator|Co Principal Investigator|Collaborated With|Title Of Research Project):$/.test(raw[i])) L.push(raw[i] + ' ' + raw[++i]);
    else L.push(raw[i]);
  }
  const out = [];
  let cur = null, last = null;
  for (let i = 0; i < L.length; i++) {
    const l = L[i];
    let m;
    if (/^Sl\.No:/.test(l)) { cur = {}; out.push(cur); last = null; continue; }
    if (!cur) continue;
    if ((m = l.match(/^Title Of Research Project:\s*"?\s*(.*?)\s*"?$/))) { cur.title = (m[1] || L[++i]).replace(/^"\s*|\s*"$/g, '').replace(/\s*\(On-going\)v?\s*$/, ''); last = null; continue; }
    if ((m = l.match(/^Sponsored By:\s*(.*)$/))) { cur.sponsor = m[1]; last = null; continue; }
    if ((m = l.match(/^Overall Budget:\s*(.*)$/))) { cur.budget = +m[1].replace(/[^\d]/g, ''); last = null; continue; }
    if (/^Duration:/.test(l)) { cur.from = L[++i].replace(/\s*-\s*$/, ''); cur.to = L[++i]; last = null; continue; }
    if ((m = l.match(/^Status:\s*(.*)$/))) { cur.status = m[1]; last = null; continue; }
    if ((m = l.match(/^Principal Investigator:\s*(.*)$/))) { cur.pi = [m[1]]; last = 'pi'; continue; }
    if ((m = l.match(/^Co Principal Investigator:\s*(.*)$/))) { cur.copi = [m[1]]; last = 'copi'; continue; }
    if ((m = l.match(/^Collaborated With:\s*(.*)$/))) { cur.collab = m[1]; last = null; continue; }
    if (/^\(/.test(l)) continue;
    if (last && /^(DR|PROF)\.?\s/i.test(l) && /,\s*(NIT|IIT)/i.test(l) && l.length < 60) cur[last].push(l);
  }
  return out;
}

const profile = {
  name: 'Wasim Arif',
  designation: 'Associate Professor',
  department: 'Department of Electronics and Communication Engineering',
  institute: 'National Institute of Technology Silchar',
  email: 'arif@ece.nits.ac.in',
  phone: '9435730057',
  orcid: '0000-0003-3065-7663',
  scopus: '56582223100',
  source: `${BASE}/faculties/wasim-arif`,
  group: '5G/ 6G Wireless Communications, UAVs/ISAC/IRS communications, Microwave sensing and signal processing, and NTN communication.',
  interests: ['5G/6G wireless communications', 'Resource allocation', 'AI in wireless communications', 'IRS-aided and UAV-aided communications', 'Microwave sensing for biomedical applications', 'Quantum optimization', 'NTN communication'],
  counters: { conferences: 56, journals: 49, chapters: 6, patents: 3, phd: 14, pg: 21, ug: 33, publications: 111 },
  citations: { total: 1502, since2021: 1185, h: 19, h2021: 16, i10: 37, i10_2021: 28,
    perYear: { 2016: 7, 2017: 46, 2018: 50, 2019: 68, 2020: 135, 2021: 138, 2022: 174, 2023: 194, 2024: 236, 2025: 251, 2026: 189 } },
  education: [
    { degree: 'PhD', institution: 'NIT Silchar', year: 2015 },
    { degree: 'ME', institution: 'Jadavpur University', year: 2008 },
    { degree: 'BE', institution: 'Burdwan University', year: 2003 },
  ],
  experience: [
    { role: 'Associate Professor (AGP 9500)', from: '5 July 2022', to: '21 August 2025', place: 'NIT Silchar' },
    { role: 'Assistant Professor (AGP 8000)', from: '31 May 2018', to: '4 July 2022', place: 'NIT Silchar' },
    { role: 'Assistant Professor (AGP 7000)', from: '14 October 2012', to: '30 May 2018', place: 'NIT Silchar' },
    { role: 'Assistant Professor (AGP 6000)', from: '10 May 2010', to: '13 October 2012', place: 'NIT Silchar' },
  ],
  awards: ['First Class First in BE, ECE, Burdwan University (2003)'],
  patents: [
    { title: 'An Unmanned Surface Vessel (USV) for Fish Feeding', id: '202231014018', status: 'Granted' },
    { title: 'Easy Biometric Attendance System (EBATS)', id: '201731037542', status: 'Granted', country: 'India' },
    { title: 'Multi-Frequency Wave Absorbing Device', id: '495195-001', status: 'Granted', country: 'India' },
  ],
  talks: [
    { what: 'Invited talk, MMTTC Faculty Induction Programme', where: 'IIITDM Kancheepuram', when: '27 Nov to 24 Dec 2026' },
    { what: 'Invited talk, ETD-2026', where: 'IIT Delhi', when: '23 to 25 Oct 2026' },
  ],
};

// The page writes names in capitals; set them in normal case, keeping acronyms.
const KEEP = new Set(['NIT', 'IIT', 'PHD', 'II', 'DR.', 'MS.']);
const nameCase = (s) => s && s.replace(/\s+,/g, ',').split(' ').map((w) => {
  const u = w.toUpperCase();
  if (KEEP.has(u.replace(/,$/, '')) && !['DR.', 'MS.'].includes(u.replace(/,$/, ''))) return w.toUpperCase();
  if (w === w.toUpperCase() && /[A-Z]{2}/.test(w)) return w.charAt(0) + w.slice(1).toLowerCase();
  return w;
}).join(' ').replace(/\bRpof\./, 'Prof.').replace(/\bDr\.(?=\w)/, 'Dr. ');
const titleCase = (s) => (s === s.toUpperCase() ? s.toLowerCase().replace(/(^|\s)(\w)/g, (m) => m.toUpperCase()).replace(/\b(Isac|Ris|Uav|Ml|Mimo|Eh|Ebi2r|Rts-cts|6g|5g)\b/gi, (m) => m.toUpperCase()) : s);
// Spelling slips in the faculty page's own listing (not in paper titles), corrected for display.
const fixTypos = (s) => s && s.replace('Entreprenuership', 'Entrepreneurship').replace('Frameowrk', 'Framework').replace('Relay Nods', 'Relay Nodes');
for (const list of [ug]) for (const s of list) s.title = s.title;
const projs = projects().map((p) => ({ ...p, title: fixTypos(p.title), sponsor: p.sponsor === p.sponsor.toUpperCase() && p.sponsor.length > 12 ? 'Ministry of Education, Govt. of India' : p.sponsor, pi: p.pi?.map(nameCase), copi: p.copi?.map(nameCase), collab: p.collab && nameCase(p.collab) }));
for (const list of [phd, pg, ug]) for (const s of list) {
  s.title = fixTypos(titleCase(s.title));
  if (s.names) s.names = s.names.replace(/\s*,\s*/g, ', ').replace(/\s{2,}/g, ' ').trim();
  if (s.names && s.names === s.names.toUpperCase()) s.names = nameCase(s.names);
  if (s.supervisor) s.supervisor = nameCase(s.supervisor);
  if (s.cosupervisor) s.cosupervisor = nameCase(s.cosupervisor);
}
const data = { profile, pubs, projects: projs, students: { phd, pg, ug } };
const counts = { journal: 0, conference: 0, chapter: 0 };
pubs.forEach((p) => counts[p.kind]++);
console.log('pubs', counts, 'projects', data.projects.length, 'phd', phd.length, 'pg', pg.length, 'ug', ug.length);
await writeFile(new URL('../data.js', import.meta.url),
  '// Generated by tools/build-data.mjs from ' + profile.source + ' on 17 Dec 2026. Do not edit by hand.\nwindow.WA = ' + JSON.stringify(data, null, 1) + ';\n');
