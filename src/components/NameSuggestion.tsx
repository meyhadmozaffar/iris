import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import type { NamingStatus } from '../hooks/useArtworkNaming';
import type { Names } from '../nameOrder';
import { WHERE_PHOTOS_GO } from '../naming';
import { colors, radius } from '../theme';

/** Asked once, before any photo is sent. The answer can be changed in Settings. */
export function AskToName({ onAnswer }: { onAnswer: (answer: 'yes' | 'no') => void }) {
  return (
    <View style={styles.ask}>
      <View style={styles.line}>
        <Ionicons name="sparkles" size={16} color={colors.iris700} />
        <Text style={styles.askTitle}>Want Iris to name the art?</Text>
      </View>
      <Text style={styles.askText}>
        Iris can suggest the title and artist for photos you add to a visit. {WHERE_PHOTOS_GO} You can change this in Settings.{' '}
        <Text style={styles.link} onPress={() => router.push('/privacy')} accessibilityRole="link">Privacy policy</Text>
      </Text>
      <View style={styles.buttons}>
        <Button label="Yes, name my photos" main onPress={() => onAnswer('yes')} />
        <Button label="No thanks" onPress={() => onAnswer('no')} />
      </View>
    </View>
  );
}

/** What Iris thinks one photo shows. Nothing is filled in until the person says it's right. */
export function NameSuggestion({ index, status, named, onLook, onUse, onDismiss }: {
  index: number;
  status: NamingStatus | undefined;
  /** The person already has a name in the fields. */
  named: boolean;
  onLook: () => void;
  onUse: (names: Pick<Names, 'artworkTitle' | 'artistName'>) => void;
  onDismiss: () => void;
}) {
  const photo = `photo ${index + 1}`;
  if (status === 'done') return null;
  if (status === undefined) {
    // E.g. a photo from a saved draft.
    return named ? null : <Button label="Name this artwork" icon onPress={onLook} hint={`Name the artwork in ${photo}`} />;
  }
  if (status === 'looking') {
    return (
      <View style={styles.line} accessibilityLiveRegion="polite">
        <ActivityIndicator size="small" color={colors.iris600} />
        <Text style={styles.note}>Looking at your photo…</Text>
      </View>
    );
  }
  if (typeof status === 'string') {
    if (named) return null;
    return (
      <View style={{ gap: 6 }} accessibilityLiveRegion="polite">
        <Text style={styles.note}>
          {status === 'unsure' ? 'Iris isn’t sure about this one. You can type the name in.'
            : status === 'limit' ? 'Iris has named all the photos it can today. You can type the name in.'
              : 'Iris couldn’t check this photo.'}
        </Text>
        {status === 'failed' && <Button label="Try again" onPress={onLook} hint={`Try naming ${photo} again`} />}
      </View>
    );
  }
  const { artworkTitle, artistName, sure, choices } = status;
  if (choices) {
    return (
      <View style={styles.found} accessibilityLiveRegion="polite">
        <Text style={styles.foundText}>Is it one of these by {artistName}? Check the title and year on the wall label.</Text>
        {choices.map((c, n) => (
          <Pressable key={n} onPress={() => onUse(c)} style={styles.choice} accessibilityRole="button"
            accessibilityLabel={`Use ${[c.artworkTitle, c.year].filter(Boolean).join(', ')} for ${photo}`}>
            <Text style={styles.foundText}><Text style={styles.title}>{c.artworkTitle}</Text>{c.year ? ` · ${c.year}` : ''}</Text>
          </Pressable>
        ))}
        <Button label="None of these" onPress={onDismiss} hint={`None of these for ${photo}`} />
      </View>
    );
  }
  return (
    <View style={styles.found} accessibilityLiveRegion="polite">
      <Text style={styles.foundText}>
        {sure ? 'This looks like ' : 'This might be '}
        {artworkTitle ? <Text style={styles.title}>{artworkTitle}</Text> : 'a work'}
        {artistName ? ` by ${artistName}` : ''}.
      </Text>
      <View style={styles.buttons}>
        <Button label="Use this" main onPress={() => onUse(status)} hint={`Use this name for ${photo}`} />
        <Button label="Not this" onPress={onDismiss} hint={`Don’t use this name for ${photo}`} />
      </View>
    </View>
  );
}

function Button({ label, onPress, main, icon, hint }: { label: string; onPress: () => void; main?: boolean; icon?: boolean; hint?: string }) {
  return (
    <Pressable onPress={onPress} hitSlop={4} style={[styles.button, main && styles.main]} accessibilityRole="button" accessibilityLabel={hint ?? label}>
      {icon && <Ionicons name="sparkles" size={13} color={colors.iris700} />}
      <Text style={[styles.buttonText, main && { color: colors.white }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  ask: { gap: 8, padding: 12, borderRadius: radius.md, backgroundColor: colors.iris100 },
  askTitle: { color: colors.iris800, fontSize: 15, fontWeight: '800', flex: 1 },
  askText: { color: colors.ink, fontSize: 13, lineHeight: 19 },
  link: { color: colors.iris700, fontWeight: '700', textDecorationLine: 'underline' },
  line: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  note: { color: colors.muted, fontSize: 12, lineHeight: 17, flexShrink: 1 },
  found: { gap: 8, padding: 8, borderRadius: radius.sm, backgroundColor: colors.iris100 },
  foundText: { color: colors.ink, fontSize: 13, lineHeight: 18 },
  choice: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 10, paddingVertical: 6, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.iris300, backgroundColor: colors.white },
  title: { fontWeight: '700', fontStyle: 'italic' },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  button: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 6, minHeight: 36, paddingHorizontal: 12, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.iris300, backgroundColor: colors.white },
  main: { backgroundColor: colors.iris700, borderColor: colors.iris700 },
  buttonText: { color: colors.iris700, fontWeight: '700', fontSize: 13 },
});
