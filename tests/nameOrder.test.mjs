import assert from 'node:assert/strict';
import test from 'node:test';

import { nameInOrder } from '../src/nameOrder.ts';

const alba = { title: 'The Alba Madonna', artistDisplayName: 'Raphael' };
const none = { artworkTitle: '', artistName: '', sure: false };
const claudeSays = { artworkTitle: 'The Idol', artistName: 'Henri Matisse', sure: false };
const never = () => assert.fail('Claude should not be asked');
const down = async () => { throw new Error('down'); };

test('a certain scanner match is used without asking Claude', async () => {
  assert.deepEqual(await nameInOrder(async () => ({ matches: [alba], sure: true }), never), { artworkTitle: 'The Alba Madonna', artistName: 'Raphael', sure: true });
});
test('Claude is asked when the scanner is unsure, finds nothing or is down', async () => {
  for (const scan of [async () => ({ matches: [alba], sure: false }), async () => ({ matches: [] }), async () => ({ matches: [], artist: 'Edgar Degas' }), down, undefined]) {
    assert.deepEqual(await nameInOrder(scan, async () => claudeSays), claudeSays);
  }
});
test('the scanner’s guess is kept when Claude can’t tell, is down or is off', async () => {
  const guess = { artworkTitle: '', artistName: 'Edgar Degas', sure: false };
  for (const claude of [async () => none, down, undefined]) assert.deepEqual(await nameInOrder(async () => ({ matches: [], artist: 'Edgar Degas' }), claude), guess);
  assert.deepEqual(await nameInOrder(async () => ({ matches: [alba] }), undefined), { artworkTitle: 'The Alba Madonna', artistName: 'Raphael', sure: false });
});
test('no names when nobody can tell, and an error when nobody could be asked', async () => {
  assert.deepEqual(await nameInOrder(async () => ({ matches: [], artist: null }), async () => none), none);
  assert.deepEqual(await nameInOrder(down, async () => none), none);
  await assert.rejects(nameInOrder(async () => ({ matches: [] }), down), /down/);
  await assert.rejects(nameInOrder(down, undefined), /down/);
});

const bird = (objectDate) => ({ title: 'Bird in Space', artistDisplayName: 'Constantin Brancusi', objectDate });
const newman = { title: 'Vir Heroicus Sublimis', artistDisplayName: 'Barnett Newman', objectDate: '1950-51' };
test('a favourite the scanner isn’t sure of is kept until Claude has had a say', async () => {
  const scan = async () => ({ matches: [], maybe: [newman], artist: 'Someone Else' });
  const guess = { artworkTitle: 'Vir Heroicus Sublimis', artistName: 'Barnett Newman', sure: false };
  assert.deepEqual(await nameInOrder(scan, async () => claudeSays), claudeSays);
  for (const claude of [async () => none, down, undefined]) assert.deepEqual(await nameInOrder(scan, claude), guess);
  // Claude knows the artist only: the scanner's work fits if it is by the same artist.
  assert.deepEqual(await nameInOrder(scan, async () => ({ artworkTitle: '', artistName: 'Barnett Newman', sure: true })), guess);
  const other = { artworkTitle: '', artistName: 'Mark Rothko', sure: false };
  assert.deepEqual(await nameInOrder(scan, async () => other), other);
});
test('several works by one artist become a choice, whatever accents Claude uses', async () => {
  const scan = async () => ({ matches: [], maybe: [bird('1928'), bird('c. 1941')] });
  const choice = { artworkTitle: '', artistName: 'Constantin Brancusi', sure: false, choices: ['1928', 'c. 1941'].map((year) => ({ artworkTitle: 'Bird in Space', artistName: 'Constantin Brancusi', year })) };
  assert.deepEqual(await nameInOrder(scan, async () => none), choice);
  assert.deepEqual(await nameInOrder(scan, async () => ({ artworkTitle: '', artistName: 'Constantin Brâncuși', sure: false })), choice);
});
