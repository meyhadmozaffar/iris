import { ScrollView, StyleSheet, Text } from 'react-native';

import { colors, fonts } from '../theme';

/**
 * In-app copy of the privacy policy. App Store Connect also needs it at a public URL:
 * the same text lives in PRIVACY.md at the repository root.
 */
const SECTIONS: [string, string][] = [
  ['What Iris is', 'Iris is a beta app for logging the art, exhibitions and galleries you visit. During the beta, the people, shows and posts you see from others are sample content.'],
  ['What we collect', 'This beta has no Iris server, accounts, analytics or ad tracking. Iris encrypts local records, including visits, reviews, drafts, recent searches and photo references. Your device manages the photo files separately.'],
  ['Photos and camera', 'If you allow it, Iris reads the photos you pick, or takes a photo with the camera, so you can attach them to a visit or use one as your profile banner. Iris only sees the photos you choose.'],
  ['Location', 'With permission, Iris uses your location in memory to sort exhibitions and show your position on the map. Without it, Iris defaults to New York. Native maps use the map service on your device. Iris does not save your device coordinates as a venue.'],
  ['Deleting your data', 'Settings → Reset demo data clears local Iris records and the encryption key. Photos in your library and any copies cached by your device are managed separately.'],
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
