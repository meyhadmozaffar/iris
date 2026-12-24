import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { matchesCity } from '../src/data/cityMatch.ts';

// emoji.ts loads images, so read the names and spellings out of its text.
const source = readFileSync(new URL('../src/data/emoji.ts', import.meta.url), 'utf8');
const cities = [...source.matchAll(/city: ("[^"]*"), landmark: "[^"]*", aliases: (\[[^\]]*\])/g)].map((m) => ({ city: JSON.parse(m[1]), aliases: JSON.parse(m[2]) }));
const stamps = (place) => cities.filter((c) => matchesCity(place, c.aliases)).map((c) => c.city);

test('every stamp is found by its own name, and by no other', () => {
  assert.ok(cities.length >= 129);
  for (const { city } of cities) assert.deepEqual(stamps(city), [city]);
});

test('places are matched however they are typed', () => {
  const cases = {
    'Chelsea, NYC': 'New York', 'Lower East Side, NYC': 'New York', 'Downtown LA': 'Los Angeles', 'Washington, DC': 'Washington', 'Washington, D.C.': 'Washington',
    'Cambridge, MA': 'Boston', 'Santiago, Chile': 'Santiago', 'São Paulo, Brazil': 'São Paulo', 'Sao Paulo': 'São Paulo', 'CDMX': 'Mexico City', 'München': 'Munich', 'Köln': 'Cologne',
    'Den Haag': 'The Hague', 'Zürich': 'Zurich', 'Seoul, South Korea': 'Seoul', 'Kowloon, Hong Kong': 'Hong Kong', 'St. Petersburg': 'Saint Petersburg', 'İstanbul': 'Istanbul',
    'Salvador, Brazil': 'Salvador', 'Porto, Portugal': 'Porto', 'Fort Kochi, India': 'Kochi', 'Saigon': 'Ho Chi Minh City', 'St Louis, MO': 'St. Louis',
  };
  for (const [place, city] of Object.entries(cases)) assert.deepEqual(stamps(place), [city], place);
});

test('look-alike places get no stamp', () => {
  for (const place of ['La Paz', 'Cambridge, UK', 'Santiago de Compostela', 'Washington Heights', 'San Salvador', 'Porto Alegre', 'Kochi, Japan', '']) assert.deepEqual(stamps(place), [], place);
});
