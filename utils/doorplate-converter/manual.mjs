// Packs a county's doorplate files, downloaded by hand from a server that
// refuses automated downloads, into ./manual/<county>.csv.gz. Only the columns
// build.mjs reads are kept, gzipped so the file stays small enough to commit.
// The files may be the MOI's JSON or its CSV layout, or a CSV with the whole
// address in one 地址 column (Hsinchu City), which is split here.
//
//   node manual.mjs 雲林縣 ~/Downloads/a.json ~/Downloads/b.json
import fs from 'node:fs/promises';
import { gzipSync } from 'node:zlib';

import { parseCsv } from './csv.mjs';

const [county, ...files] = process.argv.slice(2);
if (!county || !files.length) throw new Error('Usage: node manual.mjs <county> <file.json|file.csv>...');

const FIELDS = ['省市縣市代碼', '鄉鎮市區代碼', '街路段', '地區', '巷', '弄', '號'];

function splitAddress(address = '') {
  const match = address.normalize('NFKC').match(/^(.*?)(\d+巷)?(\d+弄)?(\d+(?:之\d+)?號.*)$/u);
  return match
    ? { 街路段: match[1], 巷: match[2], 弄: match[3], 號: match[4] }
    : { 街路段: address };
}

function readRows(file, text) {
  if (!file.toLowerCase().endsWith('.csv')) {
    return JSON.parse(text).map((row) => ({ ...row, 街路段: row['街_路段'] ?? row['街路段'] }));
  }
  const [header, ...rows] = parseCsv(text.replace(/^\uFEFF/u, '')).filter((row) => row.some(Boolean));
  const byAddress = header.includes('地址') && !header.includes('街路段');
  for (const field of byAddress ? ['省市縣市代碼', '鄉鎮市區代碼', '地址'] : FIELDS) {
    if (!header.includes(field)) throw new Error(`${file} has no ${field} column`);
  }
  return rows.map((row) => {
    const fields = Object.fromEntries(header.map((name, index) => [name, row[index]]));
    return byAddress ? { ...fields, ...splitAddress(fields['地址']) } : fields;
  });
}

const quote = (value) => (/[",\n]/u.test(value) ? `"${value.replaceAll('"', '""')}"` : value);
// The MOI layout, with coordinates left out.
const lines = ['省市縣市代碼,鄉鎮市區代碼,村里,鄰,街路段,地區,巷,弄,號'];
for (const file of files) {
  for (const row of readRows(file, await fs.readFile(file, 'utf8'))) {
    lines.push([
      row['省市縣市代碼'],
      row['鄉鎮市區代碼'],
      '',
      '',
      row['街路段'],
      row['地區'],
      row['巷'],
      row['弄'],
      row['號'],
    ].map((value) => quote(String(value ?? '').normalize('NFKC').trim())).join(','));
  }
}
await fs.mkdir(new URL('./manual/', import.meta.url), { recursive: true });
await fs.writeFile(new URL(`./manual/${county}.csv.gz`, import.meta.url), gzipSync(`${lines.join('\n')}\n`, { level: 9 }));
console.log(`${county}: packed ${lines.length - 1} rows`);
