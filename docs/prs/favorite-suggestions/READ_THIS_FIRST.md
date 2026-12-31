# Favorite suggestions, auto posters and Lately

## What changed

**Suggestions.** A card under your favorites offers your most-logged artist, genre, museum or city once you've logged it 3 times. Only you see it. If you already picked one of that kind, it offers a swap, and only for something you've logged more. "No thanks" is remembered on that device.

**Pinned or auto.** Artist, genre, museum and city posters can stay on your pick, or follow what you log most. Auto posters have a refresh icon and a label such as "Most-visited museum".

**Lately.** Between the gallery wall and the badges: your top artist, top museum and kind of art from the last 3 months, with one rotating fun fact. Until there are 3 works of one kind, the last card shows your favorite art day instead, if you have one. Visitors see it too. It's hidden if nothing was logged in that time.

![A suggestion, pinned or auto, a swap, and Lately](lately.png)

## The fun facts

| Fact | Shows when |
| --- | --- |
| In your French Romantic phase | 3 or more works from one movement |
| Art buddy: Ben | 2 or more visits together |
| Favorite art day: Saturday | 3 or more of that weekday, and no tie |
| Biggest art day: Dec 29 | 4 or more works in one day |
| On a gallery hop | 3 or more different places |
| Meeting new artists | 3 or more artists you hadn't logged before |

The line changes every 6 seconds. Tap it for the next one. It stays still on devices set to reduce motion.

## Good to know

- Phases come from a list of over 300 well-known artists in `src/data/movements.ts`. Artists who aren't on it don't count toward a phase or genre yet.
- "Brancusi" and "Constantin Brâncuși" count as the same artist, and the same work is counted once.
- Nothing new is stored except whether a poster is on auto. No Firebase rules change is needed.

## Example

Maya logs three Delacroix and Géricault works. Lately says "In your French Romantic phase", and visitors see "In their French Romantic phase".

## Checks

Typecheck, lint, unit tests and browser tests pass, as an owner and as a visitor. The people in the pictures are made up. Not checked on an iPhone.
