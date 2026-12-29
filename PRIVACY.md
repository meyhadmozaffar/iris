# Iris privacy policy

_Last updated December 2026_

**What Iris is.** Iris is a beta app for logging the art, exhibitions and galleries you visit and following friends to see what they saw.

**Your account.** Iris remembers your account on this device. If you add an email and password, Firebase Authentication handles your credentials so you can sign in on other devices. Your sign-in email is private. A device-only profile cannot be recovered once you lose access to the original session.

**What is stored, and who can see it.** Your profile (name, @handle, bio, profile photo and banner), your visits (photos, reviews, hearts, tags and who you went with), your comments and reactions, who you follow, your Want to see list, your banner artwork, your gallery wall layout and any shows you add are stored with Google Firebase, which runs Iris’s servers. Anyone using Iris can see your profile, visits, comments, reactions and follows. Iris uses no analytics or ad tracking and does not sell or share your data.

**On this device.** Drafts, recent searches and records from the device-only beta are encrypted locally. Earlier visits are not automatically published to your Firebase profile. Deleting your account clears these records. Photo files are managed separately by your device.

**Photos.** If you allow it, Iris reads the photos you pick, or takes a photo with the camera. Photos you publish on a visit or your profile are shrunk to about 1080 pixels and uploaded so other people using Iris can see them. Deleting a visit deletes its photos.

**Exhibition title lookup.** Looking up titles sends only the exhibition ID to the scanner. Filtering titles, artists and dates happens on your device.

**Optional artwork search.** If you choose Scan artwork and confirm Search, Iris sends a smaller copy of that photo and the selected exhibition ID to the Iris scanner before you publish the visit. The scanner compares it in memory with the show’s checklist, approved contributions and authorized gallery references, then searches museum collections and Wikimedia Commons if needed and discards the copy after the search. For museum matches, the scanner may compare image details and read visible text in the artwork photo. It discards the extracted text and query features after searching. Your scan is private. The scanner may request public thumbnails for possible matches from The Met using its own server connection. It does not send your photo to galleries, museums, Wikimedia Commons or Hugging Face. Opening a source link visits Wikidata or the gallery’s website in your browser.

**Scanner login and limits.** The scanner checks your Iris login. It counts your scans and submissions for the day against your account ID to prevent misuse. It does not record what you scanned with the count. Counts are removed the next time the scanner is used on a later day.

**Pairing a wall label.** Label photos are read on your device. Using details for a visit only fills in the artwork title and artist. The public visit does not include a photo of the label unless you add it yourself.

**Optional reference contributions.** Submit for review is a separate action from posting. Only contribute if you have permission. The scanner receives a smaller artwork photo and stores a thumbnail, visual features, the exhibition ID and name, confirmed label details, entry method and submission time in its own database. Reviewers can see those details. After approval, people scanning in that show may see the thumbnail and label details. Contributions are not linked to a Firebase account. Deleting a visit or account does not delete them. Keep your submission number so the scanner operator can remove the reference on request.

**Location.** If you allow it, Iris uses your approximate location while the app is open to sort exhibitions by distance. Your location is not stored or uploaded. If you say no, Iris uses New York as a default.

**Service providers.** Google Firebase stores your account and content (Authentication and Firestore). The web version is hosted on GitHub Pages; like any website host, GitHub may log basic technical details such as your IP address for security. If you send feedback through the GitHub form, what you write is public.

**Deleting your data.** Delete a visit or a comment from its page at any time. Settings → Delete account permanently deletes your profile, visits, photos, comments, reactions and follows. Shows you added to the catalog stay so other members’ visits keep working.

**Changes.** If what Iris collects changes, this policy will be updated before that version ships.
