import { ScrollView, StyleSheet, Text } from 'react-native';

import { colors } from '../theme';

/**
 * In-app copy of the privacy policy. App Store Connect also needs it at a public URL:
 * the same text lives in PRIVACY.md at the repository root.
 */
const SECTIONS: [string, string][] = [
  ["What Iris is", "Iris is a beta app for logging the art, exhibitions and galleries you visit and following friends to see what they saw."],
  ["Your account", "Iris remembers your account on this device. If you add an email and password, Firebase Authentication handles your credentials so you can log in on other devices. Your login email is private. A device-only profile cannot be recovered once you lose access to the original session."],
  ["What is stored, and who can see it", "Your profile (name, @handle, bio, profile photo and banner), your visits (photos, reviews, hearts, tags and who you went with), your comments and reactions, who you follow, your Want to see list, your banner artwork, your gallery wall layout and any shows you add are stored with Google Firebase, which runs Iris’s servers. Anyone using Iris can see your profile, visits, comments, reactions and follows. Iris uses no analytics or ad tracking and does not sell your data. It shares data only with the service providers below."],
  ["On this device", "Drafts, recent searches and records from the device-only beta are encrypted locally. Earlier visits are not automatically published to your Firebase profile. Logging out clears your unfinished draft and recent searches. Deleting your account clears all of these records. Photo files are managed separately by your device."],
  ["Photos", "If you allow it, Iris reads the photos you pick, or takes a photo with the camera. Photos you publish on a visit or your profile are shrunk to about 1080 pixels and uploaded so other people using Iris can see them. Deleting a visit deletes its photos."],
  ["Naming the art in your photos", "If you turn on naming (Iris asks first, and you can change it in Settings), each photo you add to a visit goes to the Iris scanner first, as described below. If the scanner isn’t sure, a small copy of the photo, with the show’s title, venue and listed works, is sent through Iris’s server on Google Firebase to Claude, an AI service made by Anthropic, which suggests the title and artist. Your name and account are not sent. Iris’s server doesn’t keep that copy; Anthropic may keep what it receives for up to 30 days, or longer where its policies or the law require. If you leave naming off, no photos are sent to Anthropic. Iris counts how many photos you have named each day to limit costs, and deletes the count within a few days."],
  ["Exhibition title lookup", "If you choose to look up titles, only the show’s ID goes to the Iris scanner. Filtering titles, artists and dates happens on your device."],
  ["Scanning an artwork", "If you turn on naming, or choose Scan artwork and confirm Search, Iris sends a smaller copy of that photo, the show’s ID and proof of your Iris login to the Iris scanner. The scanner compares the photo with the show’s checklist and with museum and Wikimedia Commons collections, and may read lettering in the artwork. It then discards the photo, the lettering and the comparison data. Nobody else sees your scan. To show you a match, the scanner may fetch the museum’s public picture of it; your photo is never sent to a museum, a gallery or Wikimedia. Opening a source link visits that website in your browser."],
  ["Scanner limits", "To prevent misuse, the scanner counts your scans for the day against your account ID. It does not record what you scanned. Counts are removed the next time the scanner is used on a later day."],
  ["Reading a wall label", "In the phone app, label photos are read on your device and are not sent anywhere. Only the title and artist you confirm are filled in on your visit."],
  ["Location", "If you allow it, Iris uses your approximate location while the app is open to sort exhibitions by distance. Your location is not stored or uploaded. If you say no, Iris uses New York as a default."],
  ["Service providers", "Google Firebase stores your account and content (Authentication and Firestore) and runs Iris’s server code. Anthropic names the art in photos, only if you turn that on. The web version is hosted on GitHub Pages; like any website host, GitHub may log basic technical details such as your IP address for security. If you send feedback through the GitHub form, what you write is public."],
  ["Deleting your data", "Delete a visit or a comment from its page at any time. Settings → Delete account permanently deletes your profile, visits, photos, comments, reactions and follows. Shows you added to the catalog stay so other members’ visits keep working."],
  ["Changes", "If what Iris collects changes, this policy will be updated before that version ships."],
];

export default function Privacy() {
  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.iris50 }} contentContainerStyle={{ padding: 20, paddingBottom: 40 }}>
      <Text style={styles.updated}>Last updated December 2026</Text>
      {SECTIONS.map(([h, body]) => (
        <Text key={h} style={styles.body}>
          <Text style={styles.h}>{h}{'\n'}</Text>
          {body}
        </Text>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  updated: { color: colors.muted, marginTop: 4, marginBottom: 12 },
  h: { fontWeight: '800', color: colors.iris800, fontSize: 16 },
  body: { color: colors.ink, fontSize: 15, lineHeight: 22, marginTop: 14 },
});
