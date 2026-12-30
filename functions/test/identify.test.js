import assert from 'node:assert/strict';
import test from 'node:test';

import { cleanInput, identify } from '../identify.js';

const JPEG = '/9j/4AAQSkZJRg==';
/** A client that gives this answer and remembers what it was asked. */
const client = (parsed_output, stop_reason = 'end_turn') => {
  const asked = [];
  return { asked, beta: { messages: { parse: async (body) => (asked.push(body), { stop_reason, parsed_output }) } } };
};
const input = cleanInput({ image: JPEG, show: { title: 'Water', venue: 'MoMA', works: [{ title: 'Water Lilies', artist: 'Claude Monet' }] } });

test('only a JPEG of a sensible size is accepted', () => {
  assert.equal(cleanInput(undefined), undefined);
  assert.equal(cleanInput({ image: 'iVBORw0KGgo=' }), undefined);
  assert.equal(cleanInput({ image: 'https://example.com/a.jpg' }), undefined);
  assert.equal(cleanInput({ image: '/9j/' + 'A'.repeat(2_000_000) }), undefined);
  assert.equal(cleanInput({ image: JPEG }).image, JPEG);
});

test('show details are trimmed and malformed ones dropped', () => {
  const { show } = cleanInput({ image: JPEG, show: { title: 'x'.repeat(999), venue: 5, works: [null, { title: ' A \n B ' }, ...Array(99).fill({ artist: 'C' })] } });
  assert.equal(show.title.length, 200);
  assert.equal(show.venue, '');
  assert.deepEqual(show.works[0], { title: 'A B', artist: '' });
  assert.ok(show.works.length <= 40);
});

test('a recognised work is suggested, using the photo and the show', async () => {
  const c = client({ title: 'Water Lilies', artist: 'Claude Monet', confidence: 'high' });
  assert.deepEqual(await identify(c, input), { artworkTitle: 'Water Lilies', artistName: 'Claude Monet', sure: true });
  const [image, text] = c.asked[0].messages[0].content;
  assert.equal(image.source.data, JPEG);
  assert.match(text.text, /Water Lilies/);
});

test('an unknown title keeps the artist', async () => {
  assert.deepEqual(await identify(client({ title: null, artist: 'Etel Adnan', confidence: 'medium' }), input), { artworkTitle: '', artistName: 'Etel Adnan', sure: false });
});

test('a guess is not suggested', async () => {
  assert.deepEqual(await identify(client({ title: 'Untitled', artist: 'Someone', confidence: 'low' }), input), { artworkTitle: '', artistName: '', sure: false });
});

test('a declined or broken answer is an error, not a name', async () => {
  const names = { title: 'X', artist: 'Y', confidence: 'high' };
  for (const reason of ['refusal', 'max_tokens', 'schema_enforcement_failed']) await assert.rejects(identify(client(names, reason), input));
  await assert.rejects(identify(client(null), input));
});
