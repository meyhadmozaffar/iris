# Review artwork scanning in Iris

Visitors can identify an artwork while logging a visit, check the result against a wall label and correct the details before saving. A separate, optional submission lets a visitor contribute a reference to that exhibition.

## Start with the artwork itself

Photograph the whole artwork, even if no wall label is visible. For example, a slightly angled photo of a print can still match when details across the print line up. If two candidates look similar, readable lettering in the work can help order them. A signature alone cannot establish the exact work. The separate label step remains optional.

The [scanner setup](../../../scanner/README.md#photograph-the-artwork) covers installing text recognition on the server and importing the extra Chicago and historical National Gallery batches. These collections are stored separately from the app.

## Try a visit

Use a development build connected to the [scanner service](../../../scanner/README.md). The service and its museum database run separately from the app. The scanner controls require a configured service address in release builds.

1. Start a visit for **Starry Nights**. Add [this example image](../../../assets/art/starry.jpg) as a new photo.
2. Choose **Scan artwork**, then **Search**. Expect *The Starry Night* by Vincent van Gogh. Select it to fill in the title and artist. Check that both fields remain editable.
3. Try a different photo with no close match. Choose from the show’s titles, or dismiss the search and enter the details yourself. Check that related works are clearly distinguished from listed works.
4. In the phone app, choose **Pair wall label**, then read a label with the camera or type the details. Choose **Use these details**. Confirm that only the intended photo changes and that the visit can be saved without contributing a reference.

## When Iris isn’t sure

If nothing is certain but one work stands well clear of the rest, Iris asks **Is it this?** and says to check the wall label. Tapping the work fills in the title and artist. **No, it isn’t** changes nothing. MoMA works appear without a picture, because MoMA’s pictures aren’t ours to show.

- **On 46 real photos**, it asked about two, and the right work came first both times: Brancusi’s *Bird in Space*, and Barnett Newman’s *Vir Heroicus Sublimis*, photographed behind a rope barrier. A heavily compressed copy of the Newman photo still got no suggestion.
- **How often it could be wrong:** we took 2,847 works out of the library one at a time and searched for each. A wrong work would have been suggested for 59 of 1,347 MoMA works (4%) and 12 of 1,500 older paintings (1%), often a sister piece by the same artist. These were clean museum pictures, not visitors’ photos.
- **Several versions by one artist:** if two or three works by the same named artist are close, Iris asks **Is it one of these?** and shows the years. Brancusi’s *Bird in Space* (1928) comes first, followed by the version from about 1941 and *Golden Bird*. In the same test this added a question for 32 of the MoMA works and 3 of the paintings, with the right artist 33 times out of 35. The work itself had been taken out, so none of the choices could be right.

## Check the international collection results

The [international setup](../../../scanner/README.md#international-collections) explains how to load the extra images on the scanner server. For a quick check, try a photo of *The Peasant Dance* by Pieter Bruegel the Elder. Look for Kunsthistorisches Museum, Austria, then open **View artwork on Wikidata** to inspect the source. The collection is a catalogue association and may be historical. It does not mean the painting is on display there now.

The first international import added 453 paintings from 322 collections across 57 countries. Of these collections, 266 have a single reference in this import. The catalogue includes historical collections and departments. A match depends on the exact artwork being indexed. More works can be added on the server without updating the mobile app.

The local service now reports 261,458 works. With one digitally tilted, darkened and compressed reference per country, 56 of 57 returned the correct first result. The remaining image, *The morning after Trafalgar*, matched only when tested without those changes. The independent visitor photos still produced the same 10 matches out of 20. The reference check shows whether the index works and gives no estimate of coverage for new visitors.

## What to check before release

- A regular scan sends a smaller photo and the selected show ID to the scanner. It discards the query after searching. The label photo stays on the device.
- **Submit for review** is switched off. If you [switch it on](../../../scanner/README.md#pairing-and-review), it is separate from posting. It stores a small artwork preview, recognition data and corrected fields. Pending references should stay out of results until approved.
- The development service is for local testing. Scans now need an Iris login and have daily limits, except in local mode. Submissions are switched off for the first release, because they still need moderation and deletion support. The scanner still needs a server, which the setup script prepares. Test camera permissions and label reading on physical iOS and Android devices.
- Gallery image indexing starts disabled and requires recorded permission.
- In a separate check of the detail matcher, 55 of 60 digitally distorted collection images aligned with their originals. None of 60 mismatched pairs passed. Real visitor photos still need broader testing across collections and media.
- The local Qwen experiment added no verified identifications and was removed. [Meyhad’s mobile follow-up](../../hosted-artwork-recognition.md) describes how to evaluate a hosted alternative if coverage warrants it.
