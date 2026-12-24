import { matchesCity } from './cityMatch';
import { ART_EMOJI, ArtEmoji, CITY_EMOJI, CityEmoji, REACTION_ART, ReactionArt } from './emoji';
import { REACTIONS, ReactionKey } from './types';

export const artEmojiById: Record<string, ArtEmoji> = Object.fromEntries(ART_EMOJI.map((a) => [a.id, a]));
const reactionArtById: Record<string, ReactionArt> = Object.fromEntries(REACTION_ART.map((a) => [a.id, a]));
const basicEmoji: Record<string, string> = Object.fromEntries(REACTIONS.map((r) => [r.key, r.emoji]));

/** The framed artwork behind a profile picture, if this version of Iris has it. */
export function avatarImageFor(id: string | null | undefined): number | undefined {
  return id ? artEmojiById[id]?.avatar : undefined;
}

/** The art emoji behind an `art:<id>` reaction, if it is one. */
export function artFor(key: string): ReactionArt | undefined {
  return key.startsWith('art:') ? reactionArtById[key.slice(4)] : undefined;
}

/** Whether a stored reaction is one this version of Iris can show. */
export function isReactionKey(key: unknown): key is ReactionKey {
  return typeof key === 'string' && (key in basicEmoji || !!artFor(key));
}

/** How a reaction reads in text, e.g. "😍" or "The Scream". */
export function reactionText(key: string) {
  return basicEmoji[key] ?? artFor(key)?.title ?? '';
}

/** The stamp for a city, matched loosely so "Chelsea, NYC" finds New York. */
export function cityEmojiFor(city: string | undefined): CityEmoji | undefined {
  return city ? CITY_EMOJI.find((c) => matchesCity(city, c.aliases)) : undefined;
}
