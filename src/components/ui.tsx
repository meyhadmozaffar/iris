import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { User } from '../data/types';
import { colors, radius } from '../theme';

export function Avatar({ user, size = 36 }: { user: User; size?: number }) {
  const initials = user.name
    .split(' ')
    .map((w) => w[0])
    .slice(0, 2)
    .join('');
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: user.avatarColor,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 2,
        borderColor: colors.iris200,
        overflow: 'hidden',
      }}
    >
      {user.photo ? (
        <Image source={user.photo} style={{ width: '100%', height: '100%' }} accessibilityLabel={user.name} />
      ) : (
        <Text style={{ color: colors.white, fontWeight: '700', fontSize: size * 0.38 }}>{initials}</Text>
      )}
    </View>
  );
}

export function Chip({ label, active, onPress }: { label: string; active?: boolean; onPress?: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.chip, active && styles.chipActive]} disabled={!onPress} accessibilityState={{ selected: active }}>
      <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
    </Pressable>
  );
}

export function Segmented<T extends string>({ options, value, onChange }: { options: { key: T; label: string }[]; value: T; onChange: (key: T) => void }) {
  return (
    <View style={styles.segmented}>
      {options.map((o) => {
        const active = o.key === value;
        return (
          <Pressable key={o.key} onPress={() => onChange(o.key)} style={[styles.segment, active && styles.segmentActive]} accessibilityRole="tab" accessibilityState={{ selected: active }}>
            <Text style={[styles.segmentText, active && styles.segmentTextActive]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function KindBadge({ user }: { user: User }) {
  if (user.kind === 'friend') return null;
  const label = { critic: 'Critic', curator: 'Curator', gallery: 'Gallery', influencer: 'Creator' }[user.kind];
  return (
    <View style={styles.kind}>
      <Text style={styles.kindText}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.pill, backgroundColor: colors.iris100, borderWidth: 1, borderColor: colors.line },
  chipActive: { backgroundColor: colors.iris700, borderColor: colors.iris700 },
  chipText: { color: colors.iris800, fontSize: 13, fontWeight: '600' },
  chipTextActive: { color: colors.white },
  segmented: { flexDirection: 'row', backgroundColor: colors.iris100, borderRadius: radius.pill, padding: 4 },
  segment: { flex: 1, paddingVertical: 8, borderRadius: radius.pill, alignItems: 'center' },
  segmentActive: { backgroundColor: colors.iris700 },
  segmentText: { color: colors.iris700, fontWeight: '700', fontSize: 14 },
  segmentTextActive: { color: colors.white },
  kind: { backgroundColor: colors.beardSoft, paddingHorizontal: 6, paddingVertical: 1, borderRadius: 6, marginLeft: 6 },
  kindText: { color: '#7A5A00', fontSize: 10, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 0.5 },
});
