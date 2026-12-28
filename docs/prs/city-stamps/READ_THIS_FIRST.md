# City stamps

## What changed

Iris now has **142 city stamps**, each a small round drawing of something local: the Eiffel Tower for Paris, Table Mountain for Cape Town, papel picado for Oaxaca.

![All 142 city stamps](city-stamps.png)

- **Passport:** a profile gets a new row with a stamp for every city where that person has logged art, in A–Z order. It fills in from visits already logged, so nobody has to do anything.
- **Next to venues:** a show's page and a visit's page show the city's stamp beside the venue.

## Example

Maya logs a show at a gallery in Chelsea, NYC. Her profile's **Passport** row now has the New York stamp, and so does the page for that show.

![The Passport row](passport.png)

## How to try it

1. Log a visit, or use an account that has one.
2. Open your profile and find **Passport** under the badges.
3. Open any show and look for the stamp next to the venue's name.

## What to expect

- Different ways of writing a city work: "Köln" finds Cologne, "CDMX" finds Mexico City, and "Chelsea, NYC" finds New York.
- A city without a stamp works as before, with the usual pin icon and no Passport stamp.
- No Firebase changes are needed.
- iPhone (TestFlight) users see the stamps after the next build.

## What isn't in this PR

The art reactions and artwork profile pictures are **not** included. They stay in PR #8 until they're decided on.

## Checks

Typecheck, lint, unit tests and a two-person browser test pass. Not checked on a real iPhone yet.

To change a drawing, edit `tools/emoji_city.py` and run `python3 tools/city_build.py`.
