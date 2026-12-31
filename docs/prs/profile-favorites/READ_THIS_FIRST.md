# Four favorites on your profile, as exhibition posters

## What changed

Profiles now have four favorites between the profile photo and the gallery wall, like Letterboxd's top four. Each one looks like an exhibition poster. People pick a category for each:

- Artist
- Genre
- Museum or gallery
- Painting
- City
- Work that made me cry
- Work I'd steal
- Favorite room or spot to sit in

![Choosing a background color, four favorites with pictures, and four without](favorites.png)

## How to try it

1. Open your profile and tap an empty box.
2. Pick a category, then choose from the list or type your own.
3. See the poster. Pick a background color, tap **Add your own photo** if you'd like one, then **Save to profile**.
4. Tap a poster later to change its photo, choose something else or remove it. **Undo** appears after every change.

## Good to know

- The same category can be used more than once.
- **Pictures:** the photo you add comes first, then your own visit photos, then the public-domain art in Iris. Cities use their stamp. With no picture, the name fills the poster in large type.
- Each category starts with its own color, and there are 12 to choose from. The posters sit in one small row, with the category underneath, so the gallery wall stays the focus.
- Visitors see only the filled posters. If there are none, the section is hidden.
- Favorites and their photos are public, like the rest of a profile. The privacy policy now says so.
- A replaced photo is deleted once Undo has gone away.
- No Firebase rules change is needed.

## Example

Maya picks Work that made me cry: *The Kiss*, Work I'd steal: *The Starry Night*, Favorite room or spot to sit in: "The bench by the Water Lilies" with a photo, and City: New York.

## Checks

Typecheck, lint, unit tests and browser tests pass, as an owner and as a visitor. Plans were retested because they share the slide-up panel. The people in the pictures are made up. Not checked on an iPhone.
