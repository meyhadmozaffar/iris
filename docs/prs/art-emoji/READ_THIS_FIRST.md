# Art reactions, artwork profile pictures and city stamps

## What changed

Iris has its own **58 art drawings**, each in two styles, and **21 city stamps**. 51 are of real artworks and 7 are originals in the spirit of a style. All are drawn from scratch for Iris.

**1. Art reactions (new angular style).** Under any visit, tap the **palette +** button to open "React with art". Pick one of the 58, or search ("scream", "Van Gogh"). It shows on the visit with a count, on the friend's Home tile, and in Activity ("Ben reacted with The Scream to …"). Each person has one reaction per visit.

![Reactions 1–30](reactions-1.png)
![Reactions 31–58](reactions-2.png)

**2. Profile pictures (original gold-frame style).** People who don't want to upload a photo can tap **Choose an artwork** when they sign up or edit their profile. It shows everywhere their picture does. They can change it, remove it or switch to a photo at any time. If they choose nothing, they get their initials, as before.

[The chooser](avatar-picker.png) · [Once chosen](avatar-chosen.png) · [All 58 profile pictures and 19 stamps](all-designs.png)

**3. City stamps (unchanged design).** A profile gets a **Passport** row with a stamp for every city where that person has logged art. Show pages and posts show the stamp next to the venue. Neighbourhoods count too: "Chelsea, NYC" gets the New York stamp.

## Example

Alma signs up, taps **Choose an artwork** and picks *Girl with a Pearl Earring*. Friends see it as her profile picture. Ben opens her visit, taps **palette +** and picks The Scream; her visit now shows it with "1".

Screenshots: [the reaction picker](picker.png) · [a reaction on a visit](reaction.png) · [the Passport row](passport.png)

## Why some famous works aren't here

Every drawing of a real artwork is based on one that is out of copyright. Dalí, Warhol, Frida Kahlo, Pollock, Basquiat, Georgia O'Keeffe and Yayoi Kusama are still protected, at least in some countries, and redrawing their paintings could get Iris a takedown. A *style* isn't protected, so numbers 20, 21, 46, 47, 50, 51 and 52 are Iris's own pictures in the spirit of one:

![Giant Bloom, Dotted Pear, The Swan and Judith, in both styles](four-new.png)

- **20 Giant Bloom**, a flower filling the frame, instead of an O'Keeffe
- **21 Dotted Pear**, instead of a Kusama pumpkin
- **29 The Swan, No. 9**, drawn from Hilma af Klint's 1915 painting
- **43 Judith Slaying Holofernes**, drawn from Artemisia Gentileschi's painting

![Six more, in both styles](six-new.png)


- **46 Melting Clock** (Surrealism)
- **47 Pop Portrait** (Pop Art)
- **48 The School of Athens**, Plato and Aristotle, drawn from Raphael's painting
- **49 The Two Sisters**, Théodore Chassériau's 1843 double portrait in the Louvre, instead of Kahlo's *The Two Fridas*
- **51 Drip Painting** (Abstract Expressionism)
- **52 Street Mask** (Neo-Expressionism)

## More women artists

Nine of the 58 are now by women. Besides Hilma af Klint and Artemisia Gentileschi above, these six replaced five Van Goghs and one Hokusai:

![Six works by women, in both styles](women-new.png)

- **4 Self-Portrait in a Straw Hat**, Élisabeth Vigée Le Brun
- **22 Vase with Flowers**, Rachel Ruysch
- **40 Self-Portrait**, Judith Leyster
- **44 The Cradle**, Berthe Morisot
- **45 The Child's Bath**, Mary Cassatt
- **56 The Chess Game**, Sofonisba Anguissola

The Ruysch and Anguissola were drawn from memory because their reference pictures wouldn't load.

## More Black and brown artists

These eight were added on top, so nothing was removed:

![The eight newest drawings, in both styles](eight-new.png)

- **7 The Banjo Lesson**, Henry Ossawa Tanner
- **36 The Death of Cleopatra**, Edmonia Lewis, who was Black and Ojibwe
- **24 Blue Hole, Flood Waters, Little Miami River**, Robert S. Duncanson
- **42 Queen Mother Pendant Mask (Iyoba)**, by an Edo artist of the Benin kingdom
- **12 La Calavera Catrina**, José Guadalupe Posada
- **30 Shakuntala**, Raja Ravi Varma
- **54 Dodo**, Ustad Mansur
- **50 Jazz Night**, an Iris original in the spirit of the Harlem Renaissance

The Lewis and the Duncanson were drawn from memory because their reference pictures wouldn't load.

## How to try it

1. Open Edit profile, tap **Choose an artwork**, pick one and save.
2. Open any visit, tap **palette +** and pick a reaction. Tap it again to remove it.
3. Open your profile: after you've logged a visit, the **Passport** row shows your cities.

## What I checked

- Typecheck, lint, unit tests, the 82 database rule tests, the account deletion test and the iPhone build all pass.
- Two-person browser tests, with no errors:
  - Profile picture: choosing one at sign-up, a friend seeing it, changing it, swapping to a photo and back, and removing it.
  - Reactions: the picker shows all 58, search works, and the reaction shows on the visit, on Home and in Activity.
  - Stamps: they show on the profile and the show page.
- Not checked on a real iPhone yet.

## Limits and notes

- No Firebase rule changes are needed.
- **Older versions of the app** (including the current TestFlight) don't show art reactions, and show initials for people who picked an artwork.
- A city without a stamp shows the usual pin icon.
- **Editing the drawings:** reactions are in `tools/emoji_facet.py`, profile pictures in `tools/emoji_art.py` and stamps in `tools/emoji_city.py`. Run `python3 tools/emoji_build.py` after a change.
