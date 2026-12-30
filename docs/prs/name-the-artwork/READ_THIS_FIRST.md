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

## Merging this turns it on

The server is already running. Merging switches naming on for everyone on the web beta. iPhone users get it with the next TestFlight build.

## How the server was set up

These steps are done. They need the owner of the Firebase project.

1. **Billing:** in the [Firebase console](https://console.firebase.google.com), upgrade project `iris-251ca` to the **Blaze** plan and set a budget alert. An alert only sends an email; it does not stop spending.
2. **AI key:** at [platform.claude.com](https://platform.claude.com), add a small amount of credit, leave automatic top-up off, and create an API key just for Iris. Never put the key in chat, email or this repository.
3. **Start the server:** open [Cloud Shell](https://shell.cloud.google.com) with the same Google account and run:

   ```bash
   git clone -b name-the-artwork https://github.com/meyhadmozaffar/iris.git && bash iris/functions/turn-on.sh iris-251ca
   ```

   It asks for the key, checks that it works, stores it privately in Firebase and starts the server. Nothing changes in the app yet.
To switch it off again, change `NAME_ARTWORKS` to `false` in `src/config.ts` and merge that. To stop it at once for everyone, delete the key at platform.claude.com.

## Cost

In a test with 20 real museum photos it cost **0.87 US cents per photo**, so about $9 per 1,000. Limits are 30 photos a day per person and 300 a day for everyone together, so a very busy day should be around $3. The limits are at the top of `functions/index.js`.

## What to expect

- In the same test it named an artist for 16 of 20 photos and said it wasn't sure for the other 4. None of those artists has been shown to be wrong, though a few couldn't be confirmed. It got at least one title wrong (a Lee Krasner), where it was only medium sure. Iris says "This might be…" for those.
- It should do well with famous works and readable wall labels, and often be unsure about new gallery shows.
- While someone has naming on, Iris no longer fills in a name from the show's list. People who say no still get that.
- The photo copy isn't kept on Iris's server. Anthropic may keep it for up to 30 days, or longer where its policies or the law require.

## Checks

Typecheck, lint, unit tests and a browser test of the whole flow pass, using a **stand-in** for the AI service. Accuracy and cost were measured separately with the real one. The live server answers, and turns away anyone who isn't signed in. Not checked yet: naming a real photo through the live server, and a real iPhone.
