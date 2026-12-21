# Read this first — Scan a museum label

When you add a photo to a visit, Iris can now fill in the artwork’s name and artist for you. Point the camera at the little sign next to the artwork. Iris reads the words on the sign. A picture of the painting alone won’t tell Iris who painted it.

## Try it on a phone

1. Start a visit and add a photo of an artwork.
2. Tap **Scan wall label** under that photo’s artist field. Allow camera access if asked.
3. Fill the frame with one label and take a picture. You can try it with this sample on another screen.

   > Claude Monet<br>
   > Water Lilies, 1916<br>
   > Oil on canvas

4. Check the preview. You should see **Water Lilies** as the artwork and **Claude Monet** as the artist.
5. Tap **Use details** to fill in the fields, **Swap & use** if they’re backwards, or **Cancel** to leave the photo’s details alone. You can still type corrections before saving.

## What happens to the photo?

The phone reads the label even without internet. Iris doesn’t upload the label picture or add it to the visit. The artwork photo you chose and the names you save are part of the visit as usual.

## What still needs checking?

Install a new iPhone or Android build that includes this change. The button won’t appear in the browser, Expo Go, or an older installation. Android currently reads Latin letters, such as those used in English and French. Glare and unusual layouts can confuse the scanner.

The automatic tests check how Iris picks names from text. The camera still needs a real phone test on each platform. Try the sample in airplane mode with two artwork photos in one visit. Scan for the second photo and check that the first stays unchanged. Then cancel a scan and check that any names you typed are still there.
