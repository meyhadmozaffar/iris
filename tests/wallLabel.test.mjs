import assert from 'node:assert/strict';
import test from 'node:test';

import { parseWallLabel } from '../src/wallLabel.ts';

test('reads artist first and skips biographical and medium lines', () => {
  assert.deepEqual(parseWallLabel(['Claude Monet', 'French, 1840–1926', 'Water Lilies, 1916', 'Oil on canvas']), {
    artistName: 'Claude Monet', artworkTitle: 'Water Lilies',
  });
});

test('reads dated title first and removes life dates', () => {
  assert.deepEqual(parseWallLabel(['The Two Fridas (1939)', 'Frida Kahlo (1907–1954)']), {
    artistName: 'Frida Kahlo', artworkTitle: 'The Two Fridas',
  });
});

test('explicit headings win over other text, preserving accents and title numbers', () => {
  assert.deepEqual(parseWallLabel(['Gallery 5', 'Title: Study No. 3\nArtist: Amrita Sher-Gil', 'Medium: Oil']), {
    artistName: 'Amrita Sher-Gil', artworkTitle: 'Study No. 3',
  });
  assert.deepEqual(parseWallLabel(['Les Demoiselles d’Avignon', 'By Pablo Picasso']), {
    artistName: 'Pablo Picasso', artworkTitle: 'Les Demoiselles d’Avignon',
  });
});

test('partial matches leave the other field untouched', () => {
  assert.deepEqual(parseWallLabel(['Artist: Paul Cézanne', 'Oil on canvas']), { artistName: 'Paul Cézanne' });
  assert.deepEqual(parseWallLabel(['Untitled, 1988']), { artworkTitle: 'Untitled' });
});

test('rejects empty, metadata-only and ambiguous single lines', () => {
  for (const input of [[], ['1998', 'Oil on canvas', '40 x 20 cm'], ['Gallery']]) {
    assert.deepEqual(parseWallLabel(input), {});
  }
});
