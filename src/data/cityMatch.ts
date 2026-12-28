/**
 * Whether a typed place, e.g. "Chelsea, NYC", is a city known by these spellings.
 * A spelling starting with "=" must be the whole place, for names several places share.
 */
export function matchesCity(place: string, aliases: string[]): boolean {
  const parts = place.toLowerCase().split(/[,·/]+/).map((w) => w.trim()).filter(Boolean);
  const whole = parts.join(' ');
  return aliases.some((a) => {
    if (a.startsWith('=')) return whole === a.slice(1);
    if (whole === a || parts.includes(a)) return true;
    // Two letters ("la", "sf", "dc") only count at the end, so "La Paz" isn't Los Angeles.
    return parts.some((w) => w.endsWith(` ${a}`) || (a.length > 2 && w.startsWith(`${a} `)));
  });
}
