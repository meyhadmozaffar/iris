import { Image } from 'expo-image';

import { CITY_EMOJI, CityEmoji } from '../data/cities';
import { matchesCity } from '../data/cityMatch';

/** The stamp for a city, matched loosely so "Chelsea, NYC" finds New York. */
export function cityStampFor(city: string | undefined): CityEmoji | undefined {
  return city ? CITY_EMOJI.find((c) => matchesCity(city, c.aliases)) : undefined;
}

/** A city's landmark stamp, or nothing for cities without one yet. */
export function CityStamp({ city, size = 18 }: { city: string | undefined; size?: number }) {
  const stamp = cityStampFor(city);
  if (!stamp) return null;
  return <Image source={stamp.image} style={{ width: size, height: size }} accessibilityLabel={`${stamp.city}: ${stamp.landmark}`} />;
}
