const plain = (s) => (s ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').replace(/\b(the|a|an)\b/g, ' ').replace(/\s+/g, ' ').trim();
/** Whether one name contains the other as whole words, ignoring case, accents and punctuation. */
const same = (a, b) => {
  const [x, y] = [plain(a), plain(b)];
  return !!x && !!y && (` ${x} `.includes(` ${y} `) || ` ${y} `.includes(` ${x} `));
};

/** Marks an answer the way Iris would use it: a low-confidence guess is never shown, so it counts as not sure. */
export function verdict({ title, artist, confidence }, right) {
  if (confidence === 'low' || (!title && !artist)) return 'not sure';
  const artistOk = !right.artist || same(artist, right.artist);
  if (title && right.title && same(title, right.title) && (artistOk || !artist)) return 'right';
  if (artist && right.artist && artistOk && !title) return 'artist only';
  return 'wrong';
}
