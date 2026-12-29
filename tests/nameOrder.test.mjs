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
