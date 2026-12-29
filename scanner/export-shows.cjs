// Read the same seed modules as Metro, retaining the filenames of bundled artwork.
const ts = require('typescript');
const fs = require('node:fs');
const path = require('node:path');

require.extensions['.ts'] = (module, filename) => {
  const { outputText } = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  });
  module._compile(outputText, filename);
};
require.extensions['.jpg'] = (module, filename) => {
  module.exports = path.basename(filename);
};

const { artworks, exhibitions } = require('../src/data/seed.ts');
const byId = new Map(artworks.map(work => [work.id, work]));
const shows = exhibitions.map(({ id, title, venueId, imageLink, artworkIds }) => ({
  id, title, venueId, imageLink,
  works: artworkIds.map(key => {
    const { title, artist, year, standIn, image } = byId.get(key);
    return { title: standIn ? '' : title, artist, year, file: standIn ? undefined : image };
  }),
}));
process.stdout.write(JSON.stringify(shows));
