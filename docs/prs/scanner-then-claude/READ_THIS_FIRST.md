# Scanner first, then Claude

## What changed

Iris can now name the art in a photo with its own scanner first, and ask Claude only when the scanner isn't sure.

![Asking first, a scanner match, an artist-only guess (staged with a test answer), and the switch in Settings](screens.png)

1. **The scanner looks first.** If the photo lines up with a picture in its library, Iris suggests that title and artist. Claude isn't asked, so it costs nothing extra.
2. **Claude is next.** It is asked when the scanner finds nothing, isn't sure, or is down.
3. **The scanner's suggestions come next.** They are used if Claude can't tell, or knows only the artist and it's the same one. One clear favourite becomes "This might be…". Two or three similar works by one artist become "Is it one of these?", with their years. If Claude gives a title, Claude's answer is used instead.
4. **The scanner's artist guess is the last resort.** If there is nothing to suggest, and all ten of the most similar works in the library are by one artist, Iris says "This might be a work by…".

People are asked once, before any photo is sent, and told about both. If someone agreed when only the scanner was in use, they are asked again once Claude is added. Logging out forgets the answer. While naming is on, the separate **Scan artwork** button is hidden.

Either part can be used without the other.

## Example

Maya photographs *The Alba Madonna*. The scanner has it, so Iris names it straight away. Then she photographs a Hopper that isn't in the library, so Claude is asked.

## It is switched off for now

- **Claude:** follow `docs/prs/name-the-artwork/READ_THIS_FIRST.md`.
- **Scanner:** needs a rented server (`scanner/README.md` and `scanner/deploy/setup.sh`), then its address in the `EXPO_PUBLIC_SCAN_URL` build setting.

## What we measured

- **20 real visit photos (18 artworks, 2 labels):** the scanner named 1, *The Alba Madonna*, after it was added to the library. Claude named an artist for 16. Works still in copyright can't be added from open museum data, so Claude will do most of the naming at modern and contemporary shows.
- **13 artworks photographed at MoMA**, with MoMA's on-view works in a private test library: the scanner named 9, put the right work first in its suggestions for 2, and gave no answer for 2 it doesn't have. None were wrong. Six of the 9 were certain enough to skip Claude. The other three were right too, but Claude would still be asked.
- **Guessing the artist from similar works is weak.** On 1,000 museum works, with the work itself hidden:

  | Similar works that must agree | Guesses made | Right |
  |---|---|---|
  | 8 of 10 | 8 | 4 |
  | 9 of 10 | 4 | 3 |
  | 10 of 10 (used) | 2 | 2 |

  On a real photo of a Hopper, 9 of 10 said Degas. So it takes all ten, and it will rarely speak up.

## Checks

Typecheck, lint, unit tests, the scanner's tests, and a browser test with the real scanner, photos from MoMA and a **stand-in** for Claude. Not checked yet: a rented server, the live Firebase project, and a real iPhone.
