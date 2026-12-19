import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { SearchKind, SearchTarget, suggest } from '../search';
import { userOf, useStore } from '../store';
import { colors, radius } from '../theme';
import { Avatar } from './ui';

const KIND_ICON: Record<SearchKind, keyof typeof Ionicons.glyphMap> = {
  query: 'search',
  show: 'easel-outline',
  user: 'person-outline',
  artist: 'brush-outline',
  tag: 'pricetag-outline',
};

const KIND_LABEL: Record<SearchKind, string> = { query: 'Search', show: 'Exhibition', user: 'Person', artist: 'Artist', tag: 'Tag' };

function Row({ t, leading, onPress, onRemove, sub }: { t: SearchTarget; leading: keyof typeof Ionicons.glyphMap; onPress: () => void; onRemove?: () => void; sub?: string }) {
  const user = t.kind === 'user' && t.id ? userOf(t.id) : undefined;
  return (
    <Pressable style={({ pressed }) => [styles.row, pressed && styles.pressed]} onPress={onPress} accessibilityRole="button">
      {user ? (
        <Avatar user={user} size={30} />
      ) : (
        <View style={styles.icon}>
          <Ionicons name={leading} size={16} color={colors.iris700} />
        </View>
      )}
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={styles.label} numberOfLines={1}>
          {t.kind === 'tag' ? `#${t.label}` : t.label}
        </Text>
        {!!(sub ?? t.detail) && (
          <Text style={styles.sub} numberOfLines={1}>
            {sub ?? t.detail}
          </Text>
        )}
      </View>
      {onRemove && (
        <Pressable onPress={onRemove} hitSlop={12} style={styles.remove} accessibilityLabel={`Remove ${t.label} from recent searches`}>
          <Ionicons name="close" size={18} color={colors.muted} />
        </Pressable>
      )}
    </Pressable>
  );
}

/**
 * Reddit-style panel under the search bar. Empty query: Recent, then For you.
 * While typing: a "Search for…" row, then matching shows, artists, tags and people.
 */
export function SearchDropdown({
  query,
  recent,
  forYou,
  onChoose,
  onRemoveRecent,
  onClearRecent,
}: {
  query: string;
  recent: SearchTarget[];
  forYou: SearchTarget[];
  onChoose: (t: SearchTarget) => void;
  onRemoveRecent: (t: SearchTarget) => void;
  onClearRecent: () => void;
}) {
  const { catalog, users, me } = useStore();
  const q = query.trim();

  if (!q) {
    return (
      <View style={styles.panel}>
        <View style={styles.headRow}>
          <Text style={styles.head}>Recent</Text>
          {recent.length > 0 && (
            <Pressable onPress={onClearRecent} hitSlop={10} accessibilityRole="button">
              <Text style={styles.clear}>Clear all</Text>
            </Pressable>
          )}
        </View>
        {recent.length === 0 && <Text style={styles.empty}>Your recent searches will show up here.</Text>}
        {recent.map((t) => (
          <Row key={`${t.kind}:${t.id ?? t.label}`} t={t} leading="time-outline" sub={KIND_LABEL[t.kind]} onPress={() => onChoose(t)} onRemove={() => onRemoveRecent(t)} />
        ))}

        <View style={[styles.headRow, { marginTop: 14 }]}>
          <Text style={styles.head}>For you</Text>
        </View>
        {forYou.map((t) => (
          <Row key={`fy:${t.kind}:${t.id ?? t.label}`} t={t} leading={t.icon ?? KIND_ICON[t.kind]} sub={t.reason} onPress={() => onChoose(t)} />
        ))}
      </View>
    );
  }

  const s = suggest(q, catalog, users, me);
  const groups: [string, SearchTarget[]][] = [
    ['Exhibitions', s.shows],
    ['Artists', s.artists],
    ['Tags', s.tags],
    ['People & galleries', s.people],
  ];
  const none = groups.every(([, items]) => items.length === 0);

  return (
    <View style={styles.panel}>
      <Row t={{ kind: 'query', label: `Search for “${q}”` }} leading="search" onPress={() => onChoose({ kind: 'query', label: q })} />
      {groups.map(([title, items]) =>
        items.length ? (
          <View key={title}>
            <Text style={[styles.head, { marginTop: 12, marginBottom: 4 }]}>{title}</Text>
            {items.map((t) => (
              <Row key={`${t.kind}:${t.id ?? t.label}`} t={t} leading={KIND_ICON[t.kind]} onPress={() => onChoose(t)} />
            ))}
          </View>
        ) : null,
      )}
      {none && <Text style={styles.empty}>No matches yet. Search anyway to see everything related.</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { backgroundColor: colors.white, borderRadius: radius.lg, paddingVertical: 10, paddingHorizontal: 6, borderWidth: 1, borderColor: colors.line },
  headRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 10, marginBottom: 2 },
  head: { fontWeight: '800', color: colors.iris800, fontSize: 12, letterSpacing: 0.8, textTransform: 'uppercase', paddingHorizontal: 10 },
  clear: { color: colors.iris700, fontWeight: '700', fontSize: 13 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 10, paddingVertical: 9, minHeight: 48, borderRadius: radius.md },
  pressed: { backgroundColor: colors.iris50 },
  icon: { width: 30, height: 30, borderRadius: 15, backgroundColor: colors.iris100, alignItems: 'center', justifyContent: 'center' },
  label: { color: colors.ink, fontSize: 15, fontWeight: '600' },
  sub: { color: colors.muted, fontSize: 12, marginTop: 1 },
  remove: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  empty: { color: colors.muted, fontSize: 13, paddingHorizontal: 20, paddingVertical: 10 },
});
