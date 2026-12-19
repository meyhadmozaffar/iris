import { ScrollView, StyleSheet, Text } from 'react-native';

import { colors, fonts } from '../theme';

/**
 * In-app copy of the privacy policy. App Store Connect also needs it at a public URL:
 * the same text lives in PRIVACY.md at the repository root.
 */
const SECTIONS: [string, string][] = [
  ['What Iris is', 'Iris is a beta app for logging the art, exhibitions and galleries you visit. During the beta, the people, shows and posts you see from others are sample content.'],
  ['What we collect', 'Nothing leaves your phone. The visits, reviews, photos, wall layout and banner you add are saved only on this device (on the web version, only in this browser). We have no server and no account system in this beta, and we don’t use analytics or ad tracking.'],
  ['Photos and camera', 'If you allow it, Iris reads the photos you pick, or takes a photo with the camera, so you can attach them to a visit or use one as your profile banner. Iris only sees the photos you choose.'],
  ['Location', 'If you allow it, Iris uses your approximate location while the app is open to sort exhibitions by distance. The location is not stored or sent anywhere. If you say no, Iris uses New York as a default.'],
  ['Web version', 'The web version is hosted on GitHub Pages. Like any website host, GitHub may log basic technical details such as your IP address for security; Iris itself sends nothing. If you send feedback through the GitHub form, what you write is public.'],
  ['Deleting your data', 'Settings → Reset demo data deletes everything you’ve added. Deleting the app, or clearing the browser’s site data on the web, also deletes it all.'],
  ['Changes', 'When Iris adds accounts and syncing, this policy will be updated before that version ships, and you’ll be asked before anything is uploaded.'],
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
