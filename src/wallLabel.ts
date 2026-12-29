export type LabelFields = { artworkTitle?: string; artistName?: string };

const artistPrefix = /^(?:artist|creator|by)\s*[:–-]\s*|^by\s+/i;
const titlePrefix = /^(?:title|artwork|work)\s*[:–-]\s*/i;
const biography = /\b(?:born|b\.)\s*\d{4}|\([^)]*\d{4}\s*[-–—]\s*\d{4}\b/i;
const dateSuffix = /(?:,\s*|\s+|^)[(\[]?(?:c(?:irca)?\.?\s*)?\d{4}(?:\s*[-–—/]\s*\d{2,4})?s?[)\]]?\s*$/i;
const background = /^\(?(?:\s*(?:born|b\.|died)\s*\d|(?:american|british|french|indian|italian|german|dutch|spanish|japanese|chinese)(?:$|[, (]+(?:born|b\.|\d)))/i;
const metadata = /^(?:oil\b|acrylic\b|watercolou?r\b|ink on|mixed media|bronze\b|gelatin silver|lithograph\b|dimensions|medium|date\b|year\b|gift of|collection of|courtesy|purchased|credit|accession|©)|\d\s*(?:cm|mm|inches|[x×]\s*\d)/i;

function cleanArtist(line: string) {
  return line.replace(artistPrefix, '').replace(/\s*\([^)]*\d{4}[^)]*\)\s*$/, '')
    .replace(/,?\s+(?:(?:born |b\.\s*)\d{4}|\d{4}\s*[-–—]\s*\d{4})$/i, '').trim();
}

function cleanTitle(line: string) {
  return line.replace(titlePrefix, '').replace(dateSuffix, '').trim();
}

// Prefer explicit captions. Otherwise use the first two plausible lines in reading order.
export function parseWallLabel(input: string[]): LabelFields {
  const lines = input.flatMap(line => line.split(/\r?\n/)).map(line => line.replace(/\s+/g, ' ').trim())
    .filter(line => /\p{L}/u.test(line) && line.length <= 120);
  const artist = lines.find(line => artistPrefix.test(line));
  const title = lines.find(line => titlePrefix.test(line));
  const [first, second] = lines.filter(line => !metadata.test(line) && !background.test(line) && cleanTitle(line));

  if (artist || title) {
    const other = first === artist || first === title ? second : first;
    return fields(artist ?? other, title ?? other);
  }
  if (!first) return {};
  const titleFirst = !biography.test(first) && (dateSuffix.test(first) || (second && biography.test(second)));
  if (!second && !titleFirst && !biography.test(first)) return {};
  return titleFirst ? fields(second, first) : fields(first, second);
}

function fields(artist = '', title = ''): LabelFields {
  const artistName = cleanArtist(artist);
  const artworkTitle = cleanTitle(title);
  return { ...(artistName && { artistName }), ...(artworkTitle && { artworkTitle }) };
}

/** Keep the extra fields separate from the title/artist used on public visit posts. */
export function readLabelDetails(input: string[]) {
  const lines = input.flatMap(line => line.split(/\r?\n/)).map(line => line.trim());
  const names = parseWallLabel(lines);
  const title = lines.find(line => names.artworkTitle && cleanTitle(line) === names.artworkTitle);
  const date = lines.find(line => /^(?:year|date)\s*[:–-]?\s*\d{4}/i.test(line))
    ?? (title?.match(dateSuffix)?.[0] || lines.find(line => /^\d{4}$/.test(line)));
  const medium = lines.find(line => /^medium\s*[:–-]/i.test(line))
    ?? lines.find(line => /^(?:oil\b|acrylic\b|watercolou?r\b|ink on|mixed media|bronze\b|gelatin silver|lithograph\b)/i.test(line));
  return {
    ...names,
    year: date?.replace(/^(?:year|date)?[ ,:–(\[-]*/i, '').replace(/[)\]]$/, '').trim() ?? '',
    medium: medium?.replace(/^medium\s*[:–-]\s*/i, '').trim() ?? '',
  };
}
