import { Ionicons } from '@expo/vector-icons';
import { requireOptionalNativeModule } from 'expo';
import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { Alert, Platform, Pressable, StyleSheet, Text } from 'react-native';

import { colors } from '../theme';
import { LabelFields, parseWallLabel } from '../wallLabel';
import { useToast } from './Toast';

const scanner = Platform.OS === 'web' ? null :
  requireOptionalNativeModule<{ readLabel(uri: string): Promise<string[]> }>('IrisLabel');

export function ScanLabel({ index, onApply }: { index: number; onApply: (fields: LabelFields) => void }) {
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  if (!scanner) return null;

  const scan = async () => {
    if (!scanner || busy) return;
    setBusy(true);
    try {
      if (!(await ImagePicker.requestCameraPermissionsAsync()).granted) {
        toast({ message: 'Allow camera access in Settings to scan a label.', icon: 'lock-closed-outline' });
        return;
      }
      const result = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.9 });
      if (result.canceled) return;
      const { artworkTitle, artistName } = parseWallLabel(await scanner.readLabel(result.assets[0].uri));
      if (!artworkTitle && !artistName) {
        toast({ message: 'Couldn’t read the title or artist. Try filling the frame with the label.' });
        return;
      }
      const details = [artworkTitle && `Artwork: ${artworkTitle}`, artistName && `Artist: ${artistName}`].filter(Boolean);
      Alert.alert('Use these label details?', details.join('\n'), [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Swap & use', onPress: () => onApply({ artworkTitle: artistName, artistName: artworkTitle }) },
        { text: 'Use details', onPress: () => onApply({ artworkTitle, artistName }) },
      ]);
    } catch {
      toast({ message: 'Couldn’t scan the label. Try again or enter the details by hand.', icon: 'alert-circle-outline' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Pressable onPress={scan} disabled={busy} accessibilityRole="button" accessibilityState={{ busy }}
      accessibilityLabel={`Scan wall label for photo ${index + 1}`} style={styles.scan}>
      <Ionicons name="scan-outline" size={18} color={colors.iris700} />
      <Text style={styles.text}>{busy ? 'Reading label…' : 'Scan wall label'}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  scan: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44 },
  text: { color: colors.iris700, fontSize: 13, fontWeight: '700', flexShrink: 1 },
});
