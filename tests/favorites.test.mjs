import assert from 'node:assert/strict';
import test from 'node:test';
import { cleanFavorites, searchChoices, withFavorite } from '../src/favorites.ts';

const monet = { kind: 'artist', name: 'Claude Monet' };
const lilies = { kind: 'painting', name: 'Water Lilies', by: 'Claude Monet' };
const paris = { kind: 'city', name: 'Paris' };
const cubism = { kind: 'genre', name: 'Cubism' };

test('only well-formed favorites are shown, at most four', () => {
  for (const bad of [undefined, null, 'x', {}, [null, 3, { kind: 'spam', name: 'x' }, { kind: 'city' }, { kind: 'city', name: '  ' }, { kind: 'city', name: { a: 1 } }]]) assert.deepEqual(cleanFavorites(bad), []);
  assert.equal(cleanFavorites(Array.from({ length: 9 }, (_, i) => ({ kind: 'city', name: `City ${i}` }))).length, 4);
  assert.deepEqual(cleanFavorites([{ ...lilies, extra: 1 }]), [lilies]);
  assert.equal(cleanFavorites([{ kind: 'city', name: 'x'.repeat(5000) }])[0].name.length, 100);
});

test('boxes are filled, changed and emptied', () => {
  assert.deepEqual(withFavorite([], 3, monet), [monet]);
  assert.deepEqual(withFavorite([monet, paris], 0, lilies), [lilies, paris]);
  assert.deepEqual(withFavorite([monet, paris, cubism], 1), [monet, cubism]);
  assert.deepEqual(withFavorite([monet, paris], 2, { kind: 'artist', name: 'claude monet' }), [paris, { kind: 'artist', name: 'claude monet' }]);
  assert.deepEqual(withFavorite([monet, paris, cubism], 2, monet), [paris, monet]);
});

test('search ignores accents and finds paintings by their artist', () => {
  const choices = [{ kind: 'artist', name: 'Constantin Brâncuși' }, lilies, { kind: 'painting', name: 'Lilies', by: 'Someone' }];
  assert.equal(searchChoices(choices, 'brancusi')[0].name, 'Constantin Brâncuși');
  assert.deepEqual(searchChoices(choices, 'monet lil'), [lilies]);
  assert.equal(searchChoices(choices, 'lil')[0].name, 'Lilies');
});

test('a favorite keeps a photo saved in Iris, but never a link to another site', () => {
  const photo = { uri: 'iris-photo:abc', width: 800, height: 600 };
  assert.deepEqual(cleanFavorites([{ ...paris, photo }]), [{ ...paris, photo }]);
  for (const bad of ['x', {}, { ...photo, uri: 'https://example.com/a.jpg' }, { ...photo, width: 0 }, { ...photo, height: 'tall' }]) assert.deepEqual(cleanFavorites([{ ...paris, photo: bad }]), [paris]);
  // A photo that is still on the phone stays until it is uploaded.
  assert.equal(withFavorite([], 0, { ...paris, photo: { ...photo, uri: 'file:///a.jpg' } })[0].photo.uri, 'file:///a.jpg');
});

test('the same work can be in two categories', () => {
  assert.equal(withFavorite([lilies], 1, { ...lilies, kind: 'steal' }).length, 2);
});
