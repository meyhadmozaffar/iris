import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { avatarImageFor } from '../data/reactions';
import { User } from '../data/types';
import { usePhotoUri } from '../firebase/photos';
import { avatarColorFor } from '../store';
import { colors, radius } from '../theme';

export function Avatar({ user, size = 36 }: { user: User; size?: number }) {
  const photoUri = usePhotoUri(user.photo?.uri);
  const art = user.photo ? undefined : avatarImageFor(user.avatarArt);
  const initials = (user.name || '?')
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
        backgroundColor: avatarColorFor(user.id),
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 2,
        borderColor: colors.iris200,
        overflow: 'hidden',
      }}
    >
      {user.photo && photoUri ? (
        <Image source={{ uri: photoUri }} style={{ width: '100%', height: '100%' }} accessibilityLabel={user.name} />
      ) : art ? (
        <AvatarArt image={art} label={user.name} />
      ) : (
        <Text style={{ color: colors.white, fontWeight: '700', fontSize: size * 0.38 }}>{initials}</Text>
      )}
    </View>
  );
}

/** A framed artwork filling a round profile picture: enlarged a little so its square frame falls outside the circle. */
export function AvatarArt({ image, label }: { image: number; label?: string }) {
  return <Image source={image} style={{ width: '112%', height: '112%' }} accessibilityLabel={label} />;
}

type IconName = ComponentProps<typeof Ionicons>['name'];

export function Chip({ label, icon, active, onPress }: { label: string; icon?: IconName; active?: boolean; onPress?: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.chip, active && styles.chipActive]} disabled={!onPress} accessibilityState={{ selected: active }}>
      {icon && <Ionicons name={icon} size={14} color={active ? colors.white : colors.iris800} />}
      <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
    </Pressable>
  );
}

export function Segmented<T extends string>({ options, value, onChange }: { options: { key: T; label: string; icon?: IconName }[]; value: T; onChange: (key: T) => void }) {
  return (
    <View style={styles.segmented}>
      {options.map((o) => {
        const active = o.key === value;
        return (
          <Pressable key={o.key} onPress={() => onChange(o.key)} style={[styles.segment, active && styles.segmentActive]} accessibilityRole="tab" accessibilityState={{ selected: active }}>
            {o.icon && <Ionicons name={o.icon} size={16} color={active ? colors.white : colors.iris700} />}
            <Text style={[styles.segmentText, active && styles.segmentTextActive]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  chip: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.pill, backgroundColor: colors.iris100, borderWidth: 1, borderColor: colors.line },
  chipActive: { backgroundColor: colors.iris700, borderColor: colors.iris700 },
  chipText: { color: colors.iris800, fontSize: 13, fontWeight: '600' },
  chipTextActive: { color: colors.white },
  segmented: { flexDirection: 'row', backgroundColor: colors.iris100, borderRadius: radius.pill, padding: 4 },
  segment: { flex: 1, flexDirection: 'row', justifyContent: 'center', gap: 5, paddingVertical: 8, borderRadius: radius.pill, alignItems: 'center' },
  segmentActive: { backgroundColor: colors.iris700 },
  segmentText: { flexShrink: 1, color: colors.iris700, fontWeight: '700', fontSize: 14 },
  segmentTextActive: { color: colors.white },
});
