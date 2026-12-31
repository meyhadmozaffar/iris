# Four favorites on your profile

## What changed

Profiles now have four boxes between the profile photo and the gallery wall, like Letterboxd's top four. Each person picks a category for each box:

- Artist
- Genre
- Museum or gallery
- Painting
- City

![Picking a favorite, your profile, and what a visitor sees](favorites.png)

## How to try it

1. Open your profile and tap an empty box.
2. Pick a category, then choose from the list or type your own.
3. Tap a filled box to change or remove it. **Undo** appears after every change.

## Good to know

- The same category can be used more than once, such as four favorite paintings.
- **Pictures** come from the person's own visit photos first, then the public-domain art in Iris. Cities use their stamp. Anything else shows a simple icon.
- Visitors see only the filled boxes. If there are none, the section is hidden.
- Favorites are public, like the rest of a profile. The privacy policy now mentions them.
- No Firebase rules change is needed.

## Example

Maya picks Artist: Brancusi, Painting: *Water Lilies*, City: New York and Artist: Vincent van Gogh.

## Checks

Typecheck, lint, unit tests and browser tests pass, as an owner and as a visitor. Plans were retested because they share the slide-up panel. The people in the pictures are made up. Not checked on an iPhone.
