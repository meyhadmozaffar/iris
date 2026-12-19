import assert from 'node:assert/strict';
import test from 'node:test';
import 'fake-indexeddb/auto';

import * as cipher from '../src/storage/cipher.web.ts';
import { createStorage } from '../src/storage/repository.ts';

function fixture() {
  const rows = new Map();
  const adapter = {
    getItem: async (key) => rows.get(key) ?? null,
    setItem: async (key, value) => rows.set(key, value),
    removeItem: async (key) => rows.delete(key),
    multiGet: async (keys) => keys.map((key) => [key, rows.get(key) ?? null]),
    multiRemove: async (keys) => keys.forEach((key) => rows.delete(key)),
  };
  return { rows, adapter, db: createStorage(adapter, cipher) };
}

test('migration drops coordinates, preserves text and replaces all plaintext records', async () => {
  const { rows, db, adapter } = fixture();
  const posts = [{ caption: 'private visit 🌻' }];
  rows.set('iris.state.v1', JSON.stringify({ posts, added: [{ venue: { name: 'Gallery', lat: 12, lng: 34 } }] }));
  rows.set('iris.logDraft.v1', JSON.stringify({ review: 'private draft' }));
  rows.set('iris.recentSearches.v1', JSON.stringify(['private query']));
  const state = await db.loadState();
  assert.deepEqual(state.added, [{ venue: { name: 'Gallery' } }]);
  assert.deepEqual(state.posts, posts);
  assert.deepEqual(await db.loadRecord('logDraft'), { review: 'private draft' });
  assert.deepEqual(await db.loadRecord('recentSearches'), ['private query']);
  for (const [name, value] of rows) {
    assert.ok(name.endsWith('.v2'));
    assert.ok(!value.includes('private'));
  }
  const original = rows.get('iris.posts.v2');
  await db.saveChanges({ following: new Set(['user']) });
  assert.equal(rows.get('iris.posts.v2'), original);
  const reloaded = await createStorage(adapter, cipher).loadState();
  assert.deepEqual(reloaded.posts, posts);
  assert.deepEqual(reloaded.following, ['user']);
});

test('failed migration keeps the original and blocks edits until retry', async () => {
  const { rows, adapter, db } = fixture();
  const save = adapter.setItem;
  rows.set('iris.state.v1', '{"posts":[1]}');
  adapter.setItem = async () => { throw new Error('storage full'); };
  await assert.rejects(db.loadState(), /storage full/);
  assert.ok(rows.has('iris.state.v1'));
  await assert.rejects(db.saveChanges({ posts: [] }));
  adapter.setItem = save;
  assert.deepEqual((await db.loadState()).posts, [1]);
});

test('reset drains pending writes, clears Iris records and removes the encryption key', async () => {
  const { db, rows } = fixture();
  rows.set('unrelated', 'keep');
  await db.loadState();
  await db.saveRecord('logDraft', { review: 'draft' });
  const previous = rows.get('iris.logDraft.v2');
  const pending = db.saveChanges({ posts: [1] });
  const reset = db.eraseData();
  await assert.rejects(db.saveRecord('logDraft', { review: 'stale' }));
  await Promise.all([pending, reset]);
  assert.deepEqual([...rows], [['unrelated', 'keep']]);
  await assert.rejects(cipher.decrypt('iris.logDraft.v2', previous), /Missing Iris key/);
  await db.saveChanges({ posts: [2] });
  assert.deepEqual((await db.loadState()).posts, [2]);
});

test('records left without their key are dropped, and saving works again', async () => {
  const { db, rows, adapter } = fixture();
  await db.loadState();
  await db.saveRecord('logDraft', { review: 'draft' });
  await db.saveChanges({ posts: [1] });
  // The key disappears but the encrypted records stay (e.g. IndexedDB cleared on its own).
  await cipher.forgetKey();
  const fresh = createStorage(adapter, cipher);
  const state = await fresh.loadState();
  assert.equal(state.posts, null);
  assert.equal(await fresh.loadRecord('logDraft'), null);
  assert.ok(!rows.has('iris.logDraft.v2') && !rows.has('iris.posts.v2'));
  await fresh.saveRecord('logDraft', { review: 'new draft' });
  assert.deepEqual(await fresh.loadRecord('logDraft'), { review: 'new draft' });
});

test('deletion failure reaches the caller and can be retried', async () => {
  const { db, adapter } = fixture();
  const remove = adapter.multiRemove;
  adapter.multiRemove = async () => { throw new Error('delete failed'); };
  await assert.rejects(db.eraseData(), /delete failed/);
  adapter.multiRemove = remove;
  await db.eraseData();
});
