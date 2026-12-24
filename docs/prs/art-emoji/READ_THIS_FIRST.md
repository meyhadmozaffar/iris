# Art reactions, artwork profile pictures and city stamps

## What changed

Iris has **15 art reactions**, **70 artwork profile pictures** and **142 city stamps**, all drawn from scratch for Iris. The reactions are all famous paintings and prints. Of the profile pictures, 56 are of real artworks and 14 are originals in the spirit of a style.

**1. Art reactions (new angular style).** Under any visit, tap the **palette +** button to open "React with art". Pick one of the 15: Mona Lisa, The Scream, The Starry Night, Girl with a Pearl Earring, The Great Wave, The Kiss, The Birth of Venus, The Creation of Adam, American Gothic, Water Lilies, The School of Athens, Las Meninas, Judith Slaying Holofernes, The Banjo Lesson and The Swan. It shows on the visit with a count, on the friend's Home tile, and in Activity ("Ben reacted with The Scream to …"). Each person has one reaction per visit.

![The 15 reactions](reactions.png)

**2. Profile pictures (original gold-frame style).** People who don't want to upload a photo can tap **Choose an artwork**, and search all 70, when they sign up or edit their profile. It shows everywhere their picture does. They can change it, remove it or switch to a photo at any time. If they choose nothing, they get their initials, as before.

[The chooser](avatar-picker.png) · [Once chosen](avatar-chosen.png) · [All 70 profile pictures and 142 stamps](all-designs.png)

**3. City stamps.** A profile gets a **Passport** row with a stamp for every city where that person has logged art. Show pages and posts show the stamp next to the venue. Neighbourhoods count too: "Chelsea, NYC" gets the New York stamp.

![All 142 city stamps](city-stamps.png)

Stamps are in A–Z order, in the Passport row too. The first 19 designs are unchanged and 123 are new: cities with a major art museum or a vibrant art scene in the Americas, Europe, the Middle East, Africa, Asia and Oceania. Other spellings work too, such as "Köln" for Cologne or "CDMX" for Mexico City.

## Example

Alma signs up, taps **Choose an artwork** and picks *Girl with a Pearl Earring*. Friends see it as her profile picture. Ben opens her visit, taps **palette +** and picks The Scream; her visit now shows it with "1".

Screenshots: [the reaction picker](picker.png) · [a reaction on a visit](reaction.png) · [the Passport row](passport.png)

## About the 70 profile pictures

The numbers below match [this sheet](all-designs.png).

### Why some famous works aren't here

Every drawing of a real artwork is based on one that is out of copyright. Dalí, Warhol, Frida Kahlo, Pollock, Basquiat, Faith Ringgold, Kehinde Wiley, Kerry James Marshall, Julie Mehretu, Glenn Ligon, Takashi Murakami, Georgia O'Keeffe and Yayoi Kusama are still protected, at least in some countries, and redrawing their paintings could get Iris a takedown. A *style* isn't protected, so numbers 9, 11, 25, 26, 31, 35, 47, 56, 57, 58, 61, 62, 63 and 64 are Iris's own pictures in the spirit of one:

- **25 Giant Bloom**, a flower filling the frame, instead of an O'Keeffe
- **26 Dotted Pumpkin**, an orange pumpkin as a nod to Yayoi Kusama, not a copy of her yellow and black ones
- **36 The Swan, No. 9**, drawn from Hilma af Klint's 1915 painting
- **53 Judith Slaying Holofernes**, drawn from Artemisia Gentileschi's painting

- **56 Melting Clock** (Surrealism)
- **57 Pop Portrait** (Pop Art)
- **59 The School of Athens**, Plato and Aristotle, drawn from Raphael's painting
- **60 The Two Sisters**, Théodore Chassériau's 1843 double portrait in the Louvre, instead of Kahlo's *The Two Fridas*
- **62 Drip Painting** (Abstract Expressionism)
- **63 Street Mask** (Neo-Expressionism)

### More women artists

Nine of the 70 are now by women. Besides Hilma af Klint and Artemisia Gentileschi above, these six replaced five Van Goghs and one Hokusai:

- **4 Self-Portrait in a Straw Hat**, Élisabeth Vigée Le Brun
- **27 Vase with Flowers**, Rachel Ruysch
- **49 Self-Portrait**, Judith Leyster
- **54 The Cradle**, Berthe Morisot
- **55 The Child's Bath**, Mary Cassatt
- **68 The Chess Game**, Sofonisba Anguissola

The Ruysch and Anguissola were drawn from memory because their reference pictures wouldn't load.

### More Black and brown artists

These eight were added on top, so nothing was removed:

- **7 The Banjo Lesson**, Henry Ossawa Tanner
- **44 The Death of Cleopatra**, Edmonia Lewis, who was Black and Ojibwe
- **29 Blue Hole, Flood Waters, Little Miami River**, Robert S. Duncanson
- **52 Queen Mother Pendant Mask (Iyoba)**, by an Edo artist of the Benin kingdom
- **14 La Calavera Catrina**, José Guadalupe Posada
- **37 Great Indian Fruit Bat**, Bhawani Das
- **66 Dodo**, Ustad Mansur
- **61 Jazz Night**, an Iris original in the spirit of the Harlem Renaissance

Then nine more:

Three African sculptures, drawn from the Met's free-to-use photographs:

- **42 Female Figure from an Obu**, by an Igbo artist in Nigeria
- **17 Ci Wara Headdress**, a Bamana antelope headdress from Mali
- **20 Head of an Oba**, a king of Benin, by the Edo brass-casting guild

Six Iris originals. Each nods to how an artist works, without copying a real piece or using their name in the app:

- **11 In Full Bloom**, a nod to Kehinde Wiley
- **31 Picnic by the Lake**, a nod to Kerry James Marshall
- **64 Loud Radio**, a nod to Jean-Michel Basquiat
- **35 City in Motion**, a nod to Julie Mehretu
- **58 Look Again**, a nod to Glenn Ligon
- **47 Story Quilt**, a nod to Faith Ringgold

The Lewis and the Duncanson were drawn from memory because their reference pictures wouldn't load.

### Asian works and a nod to Murakami

None of these are religious:

- **24 Night-Shining White**, Han Gan's portrait of an emperor's horse, China
- **51 Books and Scholars' Possessions**, a still life by an unidentified Korean artist
- **9 Smile Parade**, an Iris original: smiling shapes as a nod to Takashi Murakami, without his flowers

## How to try it

1. Open Edit profile, tap **Choose an artwork**, pick one and save.
2. Open any visit, tap **palette +** and pick a reaction. Tap it again to remove it.
3. Open your profile: after you've logged a visit, the **Passport** row shows your cities.

## What I checked

- Typecheck, lint, unit tests, the 82 database rule tests, the account deletion test and the iPhone build all pass.
- Two-person browser tests, with no errors:
  - Profile picture: all 70 are offered, search works, choosing one at sign-up, a friend seeing it, changing it, swapping to a photo and back, and removing it.
  - Reactions: the picker shows the 15 paintings, and the reaction shows on the visit, on Home and in Activity.
  - Stamps: they show on the profile and the show page.
- Not checked on a real iPhone yet.

## Limits and notes

- No Firebase rule changes are needed.
- **Older versions of the app** (including the current TestFlight) don't show art reactions, and show initials for people who picked an artwork.
- A city without a stamp shows the usual pin icon.
- **Editing the drawings:** reactions are in `tools/emoji_facet.py`, profile pictures in `tools/emoji_art.py` and stamps in `tools/emoji_city.py`. Run `python3 tools/emoji_build.py` after a change. To change which paintings are reactions, edit the `REACTIONS` list in `tools/emoji_art.py`: angular drawings of all 70 are kept in the tools, but only the 15 ship in the app.
