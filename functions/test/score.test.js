import assert from 'node:assert/strict';
import test from 'node:test';

import { verdict } from '../compare/score.js';

const right = { title: 'Water Lilies', artist: 'Claude Monet' };
const mark = (title, artist, confidence = 'high', key = right) => verdict({ title, artist, confidence }, key);

test('answers are marked the way Iris would use them', () => {
  assert.equal(mark('The Water Lilies', 'Monet'), 'right');
  assert.equal(mark('Water Lilies', null), 'right');
  assert.equal(mark(null, 'Claude Monet'), 'artist only');
  assert.equal(mark('Haystacks', 'Claude Monet'), 'wrong');
  assert.equal(mark('Water Lilies', 'Édouard Manet'), 'wrong');
  assert.equal(mark('Water Lilies', 'Claude Monet', 'low'), 'not sure');
  assert.equal(mark(null, null), 'not sure');
  assert.equal(mark('Les Nymphéas', 'X', 'high', { title: 'Nympheas', artist: '' }), 'right');
  assert.equal(mark('Made up', 'Somebody', 'high', { title: '', artist: 'Etel Adnan' }), 'wrong');
});
