import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { ComponentRef, useMemo, useRef, useState } from 'react';
import { Keyboard, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ArtImage } from '../../components/ArtImage';
import { OnViewWidget } from '../../components/OnViewWidget';
import { SearchDropdown } from '../../components/SearchDropdown';
import { InviteButton } from '../../components/InviteButton';
import { Avatar } from '../../components/ui';
import { useToggleFollow } from '../../hooks/useActions';
import { useRecentSearches } from '../../hooks/useRecentSearches';
import { useUserLocation } from '../../hooks/useUserLocation';
import { forYou, SearchTarget, showHaystack } from '../../search';
import { artworkById, exhibitionDates, userOf, useStore, venueById } from '../../store';
import { colors, fonts, noWebOutline, radius } from '../../theme';

export default function Search() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ q?: string }>();
  const { following, posts, users, me, catalog } = useStore();
  const toggleFollow = useToggleFollow();
  const { location } = useUserLocation();
  const { recent, add, remove, clear } = useRecentSearches();
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);

  // Native owns the live text. Reinitialize only for a programmatic replacement,
  // so a delayed render cannot write an older query over newer keystrokes.
  const [inputVersion, setInputVersion] = useState(0);
  const [query, setQuery] = useState(params.q ?? '');
  /** The search actually being shown below; the input can differ while typing. */
  const [committed, setCommitted] = useState(params.q ?? '');
  const [active, setActive] = useState(false);

  const replaceQuery = (text: string) => {
    setQuery(text);
    setInputVersion((version) => version + 1);
  };

  const [lastQuery, setLastQuery] = useState(params.q);
  if (params.q !== lastQuery) {
    setLastQuery(params.q);
    if (params.q) {
      setCommitted(params.q);
      replaceQuery(params.q);
    }
  }

  const suggestions = useMemo(() => forYou(posts, me), [posts, me]);

  const close = () => {
    setActive(false);
    Keyboard.dismiss();
    inputRef.current?.blur();
  };

  const choose = (t: SearchTarget) => {
    add({ kind: t.kind, label: t.label, id: t.id, detail: t.detail });
    close();
    if (t.kind === 'show' && t.id) return router.push(`/exhibition/${t.id}`);
    if (t.kind === 'user' && t.id) return router.push(`/user/${t.id}`);
    replaceQuery(t.label);
    setCommitted(t.label);
  };

  const q = committed.trim().toLowerCase();
  const shows = useMemo(() => q ? catalog.filter((e) => showHaystack(e.id).includes(q)) : [], [q, catalog]);
  const qHandle = q.replace(/^@/, '');
  const people = users.filter((u) => u.id !== me && (u.name.toLowerCase().includes(q) || u.handle.includes(qHandle)));
  const peopleMatched = q && people.length > 0;
  // Before searching: people you don't follow yet, newest members first.
  const suggestedPeople = users.filter((u) => u.id !== me && !following.has(u.id)).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 8);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.iris50 }}
      contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: 16, paddingBottom: 32 }}
      keyboardShouldPersistTaps="handled"
      onScrollBeginDrag={() => Keyboard.dismiss()}
    >
      {!active && <Text style={styles.h1}>Search</Text>}
      <View style={styles.barRow}>
        <View style={[styles.search, active && styles.searchActive]}>
          <Ionicons name="search" size={18} color={colors.iris500} />
          <TextInput
            key={inputVersion}
            ref={inputRef}
            defaultValue={committed}
            autoCorrect={false}
            spellCheck={false}
            onChangeText={setQuery}
            onFocus={() => setActive(true)}
            onSubmitEditing={({ nativeEvent }) => {
              const label = nativeEvent.text.trim();
              if (label) choose({ kind: 'query', label });
            }}
            returnKeyType="search"
            placeholder="Artists, museums, galleries, tags…"
            placeholderTextColor={colors.muted}
            style={styles.input}
            accessibilityLabel="Search"
          />
          {!!query && (
            <Pressable
              onPress={() => {
                inputRef.current?.clear();
                setQuery('');
                if (!active) setCommitted('');
                inputRef.current?.focus();
              }}
              hitSlop={10}
              accessibilityLabel="Clear search"
            >
              <Ionicons name="close-circle" size={18} color={colors.iris300} />
            </Pressable>
          )}
        </View>
        {active && (
          <Pressable
            onPress={() => {
              replaceQuery(committed);
              close();
            }}
            hitSlop={8}
            style={styles.cancel}
            accessibilityRole="button"
          >
            <Text style={styles.cancelText}>Cancel</Text>
          </Pressable>
        )}
      </View>

      {active ? (
        <SearchDropdown query={query} recent={recent} forYou={suggestions} onChoose={choose} onRemoveRecent={remove} onClearRecent={clear} />
      ) : q ? (
        <>
          <Text style={styles.section}>
            Results for “{committed}” · {shows.length + (peopleMatched ? people.length : 0)}
          </Text>
          {shows.map((e) => {
            const venue = venueById[e.venueId];
            return (
              <Pressable key={e.id} style={styles.row} onPress={() => router.push(`/exhibition/${e.id}`)}>
                <ArtImage artwork={artworkById[e.artworkIds[0]]} style={styles.thumb} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.rowTitle}>{e.title}</Text>
                  <Text style={styles.rowMeta}>
                    {venue.name} · {venue.city}
                  </Text>
                  <Text style={styles.rowMeta}>{exhibitionDates(e)}</Text>
                </View>
              </Pressable>
            );
          })}
          {peopleMatched && people.map((u) => <PersonRow key={u.id} userId={u.id} following={following.has(u.id)} onFollow={toggleFollow} />)}
          {shows.length === 0 && !peopleMatched && <Text style={styles.empty}>No exhibitions or people match “{committed}”. Try an artist, a city, or a tag.</Text>}
        </>
      ) : (
        <>
          <OnViewWidget location={location} />
          <Text style={styles.section}>Find friends</Text>
          <Text style={styles.sectionHint}>Search by name or @handle, or invite friends to join you.</Text>
          {suggestedPeople.map((u) => (
            <PersonRow key={u.id} userId={u.id} following={following.has(u.id)} onFollow={toggleFollow} />
          ))}
          {suggestedPeople.length === 0 && <Text style={styles.sectionHint}>You follow everyone on Iris so far.</Text>}
          <View style={{ marginTop: 6 }}>
            <InviteButton />
          </View>
        </>
      )}
    </ScrollView>
  );
}

function PersonRow({ userId, following, onFollow }: { userId: string; following: boolean; onFollow: (id: string) => void }) {
  const u = userOf(userId);
  return (
    <Pressable style={styles.row} onPress={() => router.push(`/user/${u.id}`)}>
      <Avatar user={u} size={44} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Text style={[styles.rowTitle, { flexShrink: 1 }]} numberOfLines={1}>
            {u.name}
          </Text>
        </View>
        <Text style={styles.rowMeta}>@{u.handle}</Text>
      </View>
      <Pressable onPress={() => onFollow(u.id)} style={[styles.follow, following && styles.followOn]} accessibilityRole="button">
        <Text style={[styles.followText, following && { color: colors.iris700 }]}>{following ? 'Following' : 'Follow'}</Text>
      </Pressable>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  h1: { fontFamily: fonts.serif, fontSize: 30, fontWeight: '700', color: colors.iris900, marginBottom: 12 },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 },
  search: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.white, borderRadius: radius.pill, paddingHorizontal: 14, borderWidth: 1, borderColor: colors.line },
  searchActive: { borderColor: colors.iris500, borderWidth: 1.5 },
  // The pill's purple border already shows focus.
  input: { flex: 1, minWidth: 0, paddingVertical: 11, color: colors.ink, fontSize: 15, ...noWebOutline },
  cancel: { minHeight: 44, justifyContent: 'center' },
  cancelText: { color: colors.iris700, fontWeight: '700', fontSize: 15 },
  section: { fontFamily: fonts.serif, fontSize: 20, fontWeight: '700', color: colors.ink, marginTop: 22, marginBottom: 4 },
  sectionHint: { color: colors.muted, fontSize: 13, marginBottom: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.white, padding: 10, borderRadius: radius.md, marginBottom: 10, borderWidth: 1, borderColor: colors.line },
  thumb: { width: 64, height: 64, borderRadius: 10 },
  rowTitle: { fontWeight: '700', color: colors.ink, fontSize: 15 },
  rowMeta: { color: colors.muted, fontSize: 12, marginTop: 2 },
  empty: { color: colors.muted, textAlign: 'center', padding: 20 },
  follow: { backgroundColor: colors.iris700, paddingHorizontal: 14, paddingVertical: 7, borderRadius: radius.pill },
  followOn: { backgroundColor: colors.iris100 },
  followText: { color: colors.white, fontWeight: '700', fontSize: 13 },
});
