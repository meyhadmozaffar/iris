# Art emoji and city stamps

## What changed

Iris has its own emoji set: **50 art emoji** of famous artworks and **19 city stamps** of famous landmarks. Every design is drawn from scratch for Iris.

![All 50 art emoji and 19 city stamps](all-designs.png)

**Art emoji are reactions.** Under any visit there is a new **palette +** button next to the regular emoji. It opens a "React with art" sheet with all 50, plus a search box (type "scream" or "Van Gogh").
- Pick one and it shows on the visit with a count, like the regular reactions.
- It also shows on the friend's Home tile.
- In Activity it reads "Ben reacted with The Scream to …".
- Each person still has one reaction per visit, so picking an art emoji replaces a regular one.

Some of them work as feelings, for example:
- The Scream: shock
- The Desperate Man: "omg"
- Surprised! (the tiger): surprise
- The Kiss: love
- Praying Hands: please or thanks
- the bored Cherubs: bored
- Medusa: horror

**City stamps are like a passport.**
- Your profile gets a **Passport** row with a stamp for every city you've logged art in, e.g. the Empire State Building for New York or the Eiffel Tower for Paris.
- Show pages and posts show the city's stamp next to the venue.
- Neighbourhoods count too: "Chelsea, NYC" gets the New York stamp.

The cities are Paris, New York, London, Rome, Amsterdam, Florence, Madrid, Berlin, Oslo, Lisbon, Chicago, Los Angeles, San Francisco, Tokyo, Venice, Athens, Cairo, Sydney and Barcelona.

## Why only these artworks

Every emoji is based on a work that is out of copyright (public domain). That's why Picasso, Dalí, Frida Kahlo, Magritte, Hopper, Warhol, Pollock and Krasner aren't included: their works are still protected, and copying their look into an emoji could get Iris a takedown.

## Example

Ben opens Alice's visit to *Krasner and Pollock* and taps **palette +**. He types "scream" and taps **The Scream**. Alice's visit now shows the Scream emoji with "1", and Alice's Activity says "Ben reacted with The Scream to …".

Screenshots: [the picker](picker.png) · [the reaction on a visit](reaction.png) · [the Passport row](passport.png)

## How to try it

1. Open any visit and tap the **palette +** button.
2. Pick an art emoji, then tap it again to remove it.
3. Open your profile: if you've logged a visit, the **Passport** row shows your cities.

## What I checked

- Typecheck, lint and unit tests pass.
- A two-person browser test checks that:
  - the picker lists all 50;
  - search finds The Scream;
  - the reaction saves;
  - Activity names the artwork;
  - the profile shows the New York stamp.
  No errors.
- No Firebase rule changes are needed: reactions already allow any emoji name.

## Limits and notes

- **Older versions of the app:** people on an older build (including the current TestFlight) won't see art reactions on visits until they update. Nothing breaks for them.
- **Cities without a stamp:** a city that isn't one of the 19 shows the usual pin icon. More stamps are easy to add.
- **Editing the designs:** each design is a small drawing file in `assets/emoji`. Run `python3 tools/emoji_build.py` after changing one.
- **Design notes:** the drawings are deliberately simple so they read at emoji size. Tell me which ones you'd like redrawn.
