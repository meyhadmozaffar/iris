import { Ionicons } from '@expo/vector-icons';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { haptics } from '../feedback';
import { useStore } from '../store';
import { colors } from '../theme';
import { Avatar } from './ui';

/** "Who went with you?" People you follow, tap to tag. */
export function CompanionPicker({ value, onChange }: { value: string[]; onChange: (ids: string[]) => void }) {
  const { following, users } = useStore();
  const people = users.filter((u) => following.has(u.id));
  if (!people.length) return <Text style={styles.none}>Follow your friends to tag who you went with.</Text>;

  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16 }} contentContainerStyle={styles.row}>
      {people.map((u) => {
        const on = value.includes(u.id);
        return (
          <Pressable
            key={u.id}
            style={styles.person}
            onPress={() => {
              haptics.tap();
              onChange(on ? value.filter((id) => id !== u.id) : [...value, u.id]);
            }}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: on }}
            accessibilityLabel={`Went with ${u.name}`}
          >
            <View style={[styles.ring, on && styles.ringOn]}>
              <Avatar user={u} size={48} />
              {on && (
                <View style={styles.check}>
                  <Ionicons name="checkmark" size={12} color={colors.white} />
                </View>
              )}
            </View>
            <Text style={[styles.name, on && { color: colors.iris800, fontWeight: '800' }]} numberOfLines={1}>
              {u.name.split(' ')[0]}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { gap: 14, paddingHorizontal: 16 },
  person: { alignItems: 'center', width: 58 },
  ring: { padding: 2, borderRadius: 30, borderWidth: 2, borderColor: 'transparent' },
  ringOn: { borderColor: colors.iris600 },
  check: { position: 'absolute', right: 0, bottom: 0, width: 18, height: 18, borderRadius: 9, backgroundColor: colors.iris600, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: colors.white },
  none: { color: colors.muted, fontSize: 13 },
  name: { marginTop: 4, color: colors.muted, fontSize: 12 },
});
