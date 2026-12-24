# Art reactions, artwork profile pictures and city stamps

## What changed

Iris has its own drawings of **50 famous artworks**, each in two styles, and **19 city stamps**. All are drawn from scratch for Iris.

**1. Art reactions (new angular style).** Under any visit, tap the **palette +** button to open "React with art". Pick one of the 50, or search ("scream", "Van Gogh"). It shows on the visit with a count, on the friend's Home tile, and in Activity ("Ben reacted with The Scream to …"). Each person has one reaction per visit.

![New reactions 1–25](reactions-1.png)
![New reactions 26–50](reactions-2.png)

**2. Profile pictures (original gold-frame style).** People who don't want to upload a photo can tap **Choose an artwork** when they sign up or edit their profile. It shows everywhere their picture does. They can change it, remove it or switch to a photo at any time. If they choose nothing, they get their initials, as before.

[The chooser](avatar-picker.png) · [Once chosen](avatar-chosen.png) · [All 50 profile pictures and 19 stamps](all-designs.png)

**3. City stamps (unchanged design).** A profile gets a **Passport** row with a stamp for every city where that person has logged art. Show pages and posts show the stamp next to the venue. Neighbourhoods count too: "Chelsea, NYC" gets the New York stamp.

## Example

Alma signs up, taps **Choose an artwork** and picks *Girl with a Pearl Earring*. Friends see it as her profile picture. Ben opens her visit, taps **palette +** and picks The Scream; her visit now shows it with "1".

Screenshots: [the reaction picker](picker.png) · [a reaction on a visit](reaction.png) · [the Passport row](passport.png)

## Why only these artworks

Every drawing is based on a work that is out of copyright. Picasso, Dalí, Frida Kahlo, Magritte, Hopper, Warhol, Pollock and Krasner are still protected, so they aren't included.

## How to try it

1. Open Edit profile, tap **Choose an artwork**, pick one and save.
2. Open any visit, tap **palette +** and pick a reaction. Tap it again to remove it.
3. Open your profile: after you've logged a visit, the **Passport** row shows your cities.

## What I checked

- Typecheck, lint, unit tests, the 82 database rule tests, the account deletion test and the iPhone build all pass.
- Two-person browser tests, with no errors:
  - Profile picture: choosing one at sign-up, a friend seeing it, changing it, swapping to a photo and back, and removing it.
  - Reactions: the picker shows all 50, search works, and the reaction shows on the visit, on Home and in Activity.
  - Stamps: they show on the profile and the show page.
- Not checked on a real iPhone yet.

## Limits and notes

- No Firebase rule changes are needed.
- **Older versions of the app** (including the current TestFlight) don't show art reactions, and show initials for people who picked an artwork.
- A city without a stamp shows the usual pin icon.
- **Editing the drawings:** reactions are in `tools/emoji_facet.py`, profile pictures in `tools/emoji_art.py` and stamps in `tools/emoji_city.py`. Run `python3 tools/emoji_build.py` after a change.
