import { ScrollView, StyleSheet, Text } from 'react-native';

import { colors, fonts } from '../theme';

/**
 * In-app copy of the privacy policy. App Store Connect also needs it at a public URL:
 * the same text lives in PRIVACY.md at the repository root.
 */
const SECTIONS: [string, string][] = [
  ["What Iris is", "Iris is a beta app for logging the art, exhibitions and galleries you visit and following friends to see what they saw."],
  ["Your account", "You sign in with your email address; Iris emails you a one-time sign-in link and never asks for a password. Your email is used only to sign you in and is not shown to other members."],
  ["What is stored, and who can see it", "Your profile (name, @handle, bio, profile photo and banner), your visits (photos, reviews, hearts, tags and who you went with), your comments and reactions, who you follow, your Want to see list, your gallery wall layout and any shows you add are stored with Google Firebase, which runs Iris’s servers. Anyone signed in to Iris can see your profile, visits, comments, reactions and follows; people who are not signed in can’t see anything. Iris uses no analytics or ad tracking and does not sell or share your data."],
  ["Photos and camera", "If you allow it, Iris reads the photos you pick, or takes a photo with the camera. Only the photos you attach are uploaded, resized to at most 1600 pixels."],
  ["Location", "If you allow it, Iris uses your approximate location while the app is open to sort exhibitions by distance. Your location is not stored or uploaded. If you say no, Iris uses New York as a default."],
  ["Service providers", "Google Firebase stores your account and content (Authentication, Firestore and Cloud Storage). The web version is hosted on GitHub Pages; like any website host, GitHub may log basic technical details such as your IP address for security. If you send feedback through the GitHub form, what you write is public."],
  ["Deleting your data", "Delete a visit or a comment from its page at any time. Settings → Delete account permanently deletes your profile, visits, photos, comments, reactions and follows. Shows you added to the catalog stay so other members’ visits keep working."],
  ["Changes", "If what Iris collects changes, this policy will be updated before that version ships."],
];

export default function Privacy() {
  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.iris50 }} contentContainerStyle={{ padding: 20, paddingBottom: 40 }}>
      <Text style={styles.title}>Privacy policy</Text>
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
  title: { fontFamily: fonts.serif, fontSize: 28, fontWeight: '700', color: colors.ink },
  updated: { color: colors.muted, marginTop: 4, marginBottom: 12 },
  h: { fontWeight: '800', color: colors.iris800, fontSize: 16 },
  body: { color: colors.ink, fontSize: 15, lineHeight: 22, marginTop: 14 },
});
