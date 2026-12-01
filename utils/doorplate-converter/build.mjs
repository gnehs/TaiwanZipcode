// Turns the downloaded county CSVs into one doorplate file per district.
import fs from 'node:fs/promises';

import { parseCsv } from './csv.mjs';
import { decodeZipcodeData } from '../../src/utils/zipcodeCodec.js';
import {
  compareDoorNumbers,
  normalizeRoadName,
  parseDoorNumber,
  parseDoorPath,
} from '../../src/utils/doorplates.js';

const TEMP = new URL('./temp/', import.meta.url);
const RESULT = new URL('./result/doorplates/', import.meta.url);
const PREVIOUS = new URL('../../public/doorplates/', import.meta.url);
// Below this share of usable rows, a county's export has changed shape.
const MINIMUM_KEPT = 0.85;

// Each format read into { areaCode, street, place, lane, alley, number }.
const READERS = {
  csv: (text) => parseCsv(text).slice(1).map(([, areaCode, , , street, place, lane, alley, number]) => (
    { areaCode, street, place, lane, alley, number }
  )),
  // Kinmen has named the fields in Chinese and, since late 2026, in English.
  json: (text) => JSON.parse(text).map((row) => ({
    areaCode: row['鄉鎮市區代碼'] ?? row.TownCode,
    street: row['街路段'] ?? row.Road,
    place: row['地區'] ?? row.Area,
    lane: row['巷'] ?? row.Lane,
    alley: row['弄'] ?? row.Alley,
    number: row['號'] ?? row.HouseNumber,
  })),
  // Keelung names the district instead of coding it, and has no 地區 column.
  'no-place-csv': (text) => parseCsv(text).slice(1).map(([, areaCode, , , street, lane, alley, number]) => (
    { areaCode, street, place: '', lane, alley, number }
  )),
};

const manifest = JSON.parse(await fs.readFile(new URL('manifest.json', TEMP), 'utf8'));

const zipcodeData = decodeZipcodeData(
  await fs.readFile(new URL('../../src/assets/zipcode.txt', import.meta.url), 'utf8'),
);

// district file name → road → door path → house numbers
const districts = new Map();
for (const { county, format, files, failed } of manifest) {
  if (failed) continue;
  const areasOfRoad = new Map();
  for (const [area, { roads }] of Object.entries(zipcodeData[county].areas)) {
    for (const road of Object.keys(roads)) {
      if (!areasOfRoad.has(road)) areasOfRoad.set(road, new Set());
      areasOfRoad.get(road).add(area);
    }
  }

  // The files name districts by code only; each code is the district its roads fall in.
  const rows = [];
  for (const file of files) {
    for (const row of READERS[format](await fs.readFile(new URL(file, TEMP), 'utf8'))) rows.push(row);
  }
  const doors = [];
  const votes = new Map();
  for (const { areaCode, street, place, lane, alley, number } of rows) {
    const road = normalizeRoadName(street) || normalizeRoadName(place);
    const doorPath = parseDoorPath(lane, alley);
    const door = parseDoorNumber(number);
    const areas = areasOfRoad.get(road);
    if (!areas || doorPath === null || !door) continue;
    if (!votes.has(areaCode)) votes.set(areaCode, new Map());
    for (const area of areas) votes.get(areaCode).set(area, (votes.get(areaCode).get(area) ?? 0) + 1);
    doors.push({ areaCode, road, doorPath, door });
  }
  const areaOfCode = new Map([...votes].map(([code, tally]) => [
    code,
    [...tally].sort((a, b) => b[1] - a[1])[0][0],
  ]));

  let kept = 0;
  for (const { areaCode, road, doorPath, door } of doors) {
    const area = areaOfCode.get(areaCode);
    if (!areasOfRoad.get(road).has(area)) continue;
    const name = `${county}${area}`;
    if (!districts.has(name)) districts.set(name, new Map());
    const roads = districts.get(name);
    if (!roads.has(road)) roads.set(road, new Map());
    if (!roads.get(road).has(doorPath)) roads.get(road).set(doorPath, new Set());
    roads.get(road).get(doorPath).add(door);
    kept += 1;
  }
  const share = kept / rows.length;
  console.log(`${county}: kept ${kept} of ${rows.length} rows (${(share * 100).toFixed(1)}%)`);
  if (share < MINIMUM_KEPT) throw new Error(`${county}: only ${(share * 100).toFixed(1)}% of rows were usable`);
}

await fs.rm(RESULT, { recursive: true, force: true });
await fs.mkdir(RESULT, { recursive: true });

// A county that could not be downloaded keeps its last build.
const previousNames = JSON.parse(await fs.readFile(new URL('index.json', PREVIOUS), 'utf8'));
const previousDates = JSON.parse(await fs.readFile(new URL('dates.json', PREVIOUS), 'utf8'));
const dates = {};
const carried = [];
for (const { county, date, failed } of manifest) {
  if (!failed) {
    dates[county] = date;
    continue;
  }
  if (!previousDates[county]) throw new Error(`${county}: no last build to keep, since ${failed}`);
  dates[county] = previousDates[county];
  for (const name of previousNames.filter((previous) => previous.startsWith(county))) {
    await fs.copyFile(new URL(`${name}.json`, PREVIOUS), new URL(`${name}.json`, RESULT));
    carried.push(name);
  }
  console.log(`${county}: kept the last build`);
}

const names = [...districts.keys(), ...carried].sort();
for (const name of districts.keys()) {
  const roads = Object.fromEntries([...districts.get(name)].sort().map(([road, paths]) => [
    road,
    Object.fromEntries([...paths].sort().map(([doorPath, doors]) => [
      doorPath,
      [...doors].sort(compareDoorNumbers).join(','),
    ])),
  ]));
  await fs.writeFile(new URL(`${name}.json`, RESULT), JSON.stringify(roads));
}
await fs.writeFile(new URL('index.json', RESULT), JSON.stringify(names));
// When each county's file was taken: kind 'data' is a date the county named,
// 'updated' only when the file was last uploaded.
await fs.writeFile(new URL('dates.json', RESULT), JSON.stringify(dates));
console.log(`Wrote ${names.length} district files`);
