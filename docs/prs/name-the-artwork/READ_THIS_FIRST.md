# Name the artwork

## What changed

When someone adds a photo to a visit, Iris can suggest the artwork's title and artist.

![Asking first, a suggestion, and the switch in Settings](naming.png)

- **It asks first.** The first time, Iris explains that photos go to an AI service and waits for a yes. The choice can be changed in Settings.
- **It only suggests.** Nothing is filled in until the person taps **Use this**. Names can still be typed or edited.
- **It says when it isn't sure,** rather than guessing.
- **It only sees photos someone adds to a visit.** It never looks through their photo library.

## Example

Maya adds a photo of a painting of a pond. Iris says "This looks like *Water Lilies* by Claude Monet." She taps **Use this** and both names are filled in.

## It is switched off for now

Merging this changes nothing people can see, except the updated privacy policy. It starts working after the steps below.

## To turn it on

These need the owner of the Firebase project, on a computer with this repository.

1. **Firebase:** in the [Firebase console](https://console.firebase.google.com), upgrade project `iris-251ca` to the **Blaze** plan. Set a budget alert. An alert only sends an email; it does not stop spending.
2. **AI service:** make an account at [platform.claude.com](https://platform.claude.com), add a small amount of credit, leave automatic top-up off, and create an API key. Never put the key in chat, email or this repository.
3. **Save the key and start the server.** The second command asks for the key and stores it privately in Firebase:

   ```bash
   npx firebase login
   npx firebase functions:secrets:set ANTHROPIC_API_KEY --project iris-251ca
   npm install --prefix functions
   npx firebase deploy --only functions,firestore:indexes --project iris-251ca
   ```

4. **Switch it on:** in `src/config.ts`, change `USE_EMULATORS || false` to `true`, and merge that. iPhone users get it with the next TestFlight build.

To switch it off again, change it back. To stop it at once for everyone, delete the key at platform.claude.com.

## Cost

An estimate, not measured yet: **about 1 to 2 US cents per photo**. Limits are 30 photos a day per person and 300 a day for everyone together, so a very busy day should be around $6 or less. The limits are at the top of `functions/index.js`.

## What to expect

- It should do well with famous works and readable wall labels, and often be unsure about new gallery shows.
- While someone has naming on, Iris no longer fills in a name from the show's list. People who say no still get that.
- The photo copy isn't kept on Iris's server. Anthropic may keep it for up to 30 days, or longer where its policies or the law require.

## Checks

Typecheck, lint, unit tests and a browser test of the whole flow pass, using a **stand-in** for the AI service. Not checked yet: how accurate the real service is, the real cost, and a real iPhone.
