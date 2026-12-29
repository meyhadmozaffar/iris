# Review artwork scanning in Iris

Visitors can identify an artwork while logging a visit, check the result against a wall label and correct the details before saving. A separate, optional submission lets a visitor contribute a reference to that exhibition.

## Start with the artwork itself

Photograph the whole artwork, even if no wall label is visible. For example, a slightly angled photo of a print can still match when details across the print line up. If two candidates look similar, readable lettering in the work can help order them. A signature alone cannot establish the exact work. The separate label step remains optional.

The [scanner setup](../../../scanner/README.md#photograph-the-artwork) covers installing text recognition on the server and importing the extra Chicago and historical National Gallery batches. These collections are stored separately from the app.

## Try a visit

Use a development build connected to the [scanner service](../../../scanner/README.md). The service and its museum database run separately from the app. The scanner controls require a configured service address in release builds.

1. Start a visit for **Starry Nights**. Add [this example image](../../../assets/art/starry.jpg) as a new photo.
2. Choose **Scan artwork**, then **Search**. Expect *The Starry Night* by Vincent van Gogh. Select it to fill in the title and artist. Check that both fields remain editable.
3. Try a different photo with no close match. Look up titles for the selected show or dismiss the search and choose **Pair wall label**. Check that related works are clearly distinguished from listed works.
4. Read a label with the camera or type the details. Choose **Use for visit only**. Confirm that only the intended photo changes and that the visit can be saved without contributing a reference.

## What to check before release

- A regular scan sends a smaller photo and the selected show ID to the scanner. It discards the query after searching. The label photo stays on the device.
- **Submit for review** is separate from posting. It stores a small artwork preview, recognition data and corrected fields. Pending references should stay out of results until approved.
- The development service is for local testing. Public use still needs authentication, rate limits, moderation, deletion support and a secure deployment. Test camera permissions and label reading on physical iOS and Android devices.
- The local index grew from 260,456 to 261,005 distinct works. The same 10 of 20 visitor photos matched before and after the change. This small sample cannot predict overall coverage. The other 10 stayed unidentified. Gallery image indexing starts disabled and requires recorded permission.
- In a separate check of the detail matcher, 55 of 60 digitally distorted collection images aligned with their originals. None of 60 mismatched pairs passed. Real visitor photos still need broader testing across collections and media.
- The local Qwen experiment added no verified identifications and was removed. [Meyhad’s mobile follow-up](../../hosted-artwork-recognition.md) describes how to evaluate a hosted alternative if coverage warrants it.
