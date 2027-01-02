import assert from 'node:assert/strict';
import test from 'node:test';
import { MOVEMENTS } from '../src/data/movements.ts';
import { cleanFavorites, GENRES, plain, withFavorite } from '../src/favorites.ts';
import { artHabit, behindCard, funFacts, movementOf, resolveFavorite, suggestFavorite, suggestionKey, topsOf } from '../src/lately.ts';

const NOW = new Date(2026, 5, 24, 18).getTime(); // a Wednesday
const ago = (days) => NOW - days * 864e5;
const visit = (days, works = [], more = {}) => ({ id: `d${days}`, at: ago(days), venue: 'The Met', city: 'New York', withIds: [], works: works.map(([artist, title]) => ({ artist, title })), ...more });
const brancusi = [['Constantin Brâncuși', 'A Muse'], ['Brancusi', 'Bird in Space'], ['Constantin Brancusi', 'Fish']];
const people = (id) => ({ ben: 'Ben', cara: 'Cara' })[id];

test('counts works once, joins spellings of an artist, and ignores groups', () => {
  const tops = topsOf([visit(1, brancusi), visit(2, [['Brancusi', 'Fish'], ['Group exhibition', 'x'], ['Claude Monet', 'Untitled']])]);
  assert.equal(tops.artist.count, 3);
  assert.equal(plain(tops.artist.name), 'constantin brancusi');
  assert.deepEqual(tops.place, { name: 'The Met', count: 2 });
  assert.deepEqual(topsOf([]), { artist: undefined, genre: undefined, place: undefined, city: undefined });
});

test('auto follows the leader, pinned stays', () => {
  const tops = topsOf([visit(1, brancusi)]);
  assert.equal(resolveFavorite({ kind: 'place', name: 'MoMA', auto: true }, tops).name, 'The Met');
  assert.equal(resolveFavorite({ kind: 'place', name: 'MoMA' }, tops).name, 'MoMA');
  assert.equal(resolveFavorite({ kind: 'place', name: 'MoMA', auto: true }, {}).name, 'MoMA');
  assert.deepEqual(cleanFavorites([{ kind: 'spot', name: 'Bench', auto: true }, { kind: 'city', name: 'Paris', auto: 'yes' }]), [{ kind: 'spot', name: 'Bench' }, { kind: 'city', name: 'Paris' }]);
  // An auto poster that lands on a pinned pick doesn't delete it, but there's only one auto poster per category.
  const pinned = { kind: 'artist', name: 'Monet' };
  const auto = { ...pinned, auto: true };
  assert.equal(withFavorite([pinned], 1, auto).length, 2);
  assert.equal(withFavorite([pinned, auto], 2, { ...auto, name: 'Miró' }).length, 2);
});

test('suggests from three on, never twice, and only swaps for something logged more', () => {
  const only = (works) => [visit(1, works, { venue: '', city: '' })];
  const seen = only([...brancusi, ['Claude Monet', 'Haystacks']]);
  const work = (name) => ({ kind: 'painting', name });
  const artist = (name, more) => ({ kind: 'artist', name, ...more });
  const kindOf = (favorites, declined = []) => suggestFavorite(favorites, seen, declined, 4)?.kind;
  const s = suggestFavorite([], seen, [], 4);
  assert.deepEqual([s.kind, s.count, s.index, s.replaces], ['artist', 3, 0, undefined]);
  assert.notEqual(kindOf([], [suggestionKey(s)]), 'artist');
  assert.equal(suggestFavorite([], only(brancusi.slice(1)), [], 4), undefined);
  assert.notEqual(kindOf([artist('Brancusi')]), 'artist');
  assert.notEqual(kindOf([artist('X', { auto: true })]), 'artist');
  assert.equal(kindOf(['a', 'b', 'c', 'd'].map(work)), undefined);
  // Monet was logged once, Brancusi three times: offer a swap, even with a box free.
  for (const others of [[], [work('b'), work('c')]]) {
    const swap = suggestFavorite([work('a'), artist('Monet'), ...others], seen, [], 4);
    assert.deepEqual([swap.index, swap.replaces.name], [1, 'Monet']);
  }
  const even = only([...brancusi, ['Claude Monet', 'a'], ['Monet', 'b'], ['Monet', 'c']]);
  assert.notEqual(suggestFavorite([artist('Monet')], even, [], 4)?.kind, 'artist');
  assert.notEqual(kindOf([artist('Monet'), artist('Miró')]), 'artist');
});

test('fun facts need enough behind them', () => {
  const romantic = [['Eugène Delacroix', 'Liberty'], ['Delacroix', 'Tiger'], ['Théodore Géricault', 'Raft']];
  const text = (visits, whose) => funFacts(visits, NOW, people, whose).map((f) => `${f.text} (${f.detail})`);
  assert.deepEqual(text([visit(1, romantic.slice(1))]), []);
  assert.deepEqual(text([visit(1, romantic)]), ['In your French Romantic phase (3 works)']);
  assert.deepEqual(text([visit(1, romantic)], 'their'), ['In their French Romantic phase (3 works)']);
  assert.deepEqual(text([visit(200, romantic)]), []);
  assert.deepEqual(text([visit(1, [], { withIds: ['ben', 'cara'] }), visit(2, [], { withIds: ['ben'] })]), ['Art buddy: Ben (2 visits together)']);
  assert.deepEqual(text([visit(1, [], { withIds: ['gone'] }), visit(2, [], { withIds: ['gone'] })]), []);
  // Three Saturdays; two shows on one of them still make one art day.
  const saturdays = [visit(4), visit(4), visit(11), visit(18), visit(1)];
  assert.deepEqual(text(saturdays), ['Favorite art day: Saturday (3 Saturdays)']);
  assert.deepEqual(text([...saturdays, visit(8), visit(15)]), []); // tied with Tuesdays
  const big = [1, 2, 3, 4].map((n) => ['Someone New', `Work ${n}`]);
  assert.deepEqual(text([visit(3, big)]), ['Biggest art day: Jun 21 (4 works)']);
  assert.deepEqual(text(['A', 'B', 'C'].map((venue, i) => visit(i + 1, [], { venue }))), ['On a gallery hop (3 different places)']);
  assert.deepEqual(text([visit(150, [['Old Friend', 'x']]), visit(1, [['Ana', 'a'], ['Bo', 'b'], ['Cy', 'c'], ['Old Friend', 'd']].slice(0, 3))]), ['Meeting new artists (3 first-timers)']);
});

test('the habit card shows the kind of art, or the usual day when that is unclear', () => {
  const munch = [['Edvard Munch', 'The Scream'], ['Munch', 'Vampire'], ['Edvard Munch', 'The Kiss']];
  assert.equal(artHabit([]), undefined);
  assert.deepEqual(artHabit([visit(1, munch), visit(8)]), { kind: 'art', name: 'Expressionism', count: 3 });
  assert.deepEqual(artHabit([visit(4, munch.slice(1)), visit(11), visit(1)]), { kind: 'day', name: 'Saturday', count: 2 });
  assert.deepEqual(artHabit([visit(4, munch.slice(2)), visit(4)]), { kind: 'art', name: 'Expressionism', count: 1 });
  assert.equal(artHabit([visit(4), visit(1)]), undefined);
});

test('every number can show what is behind it', () => {
  const list = [
    visit(4, [['Delacroix', 'Tiger'], ['Someone', 'x']], { withIds: ['ben'] }),
    visit(11, [['Eugène Delacroix', 'Tiger'], ['Eugène Delacroix', 'Liberty'], ['Théodore Géricault', 'Raft']], { withIds: ['ben'], venue: 'MoMA' }),
    visit(18, [], { venue: 'Whitney' }),
  ];
  const ids = (behind) => behind.map((b) => (b.work === undefined ? b.visitId : `${b.visitId}/${b.work}`));
  const facts = Object.fromEntries(funFacts(list, NOW, people).map((f) => [f.text, f]));
  // The same work logged twice shows once, from the newer visit.
  assert.deepEqual(ids(facts['In your French Romantic phase'].behind), ['d4/0', 'd11/1', 'd11/2']);
  assert.deepEqual(ids(facts['Art buddy: Ben'].behind), ['d4', 'd11']);
  assert.deepEqual(ids(facts['Favorite art day: Saturday'].behind), ['d4', 'd11', 'd18']);
  assert.deepEqual(ids(facts['On a gallery hop'].behind), ['d4', 'd11', 'd18']);
  const tops = topsOf(list);
  assert.equal(behindCard(list, 'artist', tops.artist.name).length, tops.artist.count);
  assert.equal(behindCard(list, 'genre', tops.genre.name).length, tops.genre.count);
  assert.deepEqual(ids(behindCard(list, 'place', 'moma')), ['d11']);
  assert.equal(behindCard(list, 'day', 'Saturday').length, 3);
});

test('the artist list is consistent', () => {
  const all = MOVEMENTS.flatMap((m) => m.artists.map(plain));
  assert.equal(new Set(all).size, all.length, all.filter((a, i) => all.indexOf(a) !== i).join());
  for (const m of MOVEMENTS) assert.ok(GENRES.includes(m.genre), m.genre);
  assert.equal(movementOf('Delacroix').phase, 'French Romantic');
  assert.equal(movementOf('van Gogh').phase, 'Post-Impressionist');
  assert.equal(movementOf('de Kooning').phase, 'Abstract Expressionist');
  assert.equal(movementOf('Nobody Known'), undefined);
});
