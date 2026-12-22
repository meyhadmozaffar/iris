import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import type { Exhibition } from '../data/types';
import { logHighlights } from '../data/seed';
import { NEARBY_KM } from '../featured';
import { haptics } from '../feedback';
import { useUserLocation } from '../hooks/useUserLocation';
import { showHaystack } from '../search';
import { artworkById, distanceKm, exhibitionById, exhibitionDates, isClosed, isJustClosed, shortArtist, useStore, venueById } from '../store';
import { colors, fonts, noWebOutline, radius } from '../theme';
import { AddShowForm } from './AddShowForm';
import { ArtImage } from './ArtImage';

const NEARBY_SHOWS = 30;

/**
 * Shows near you first (our highlighted shows, then the closest galleries), then highlighted shows elsewhere.
 * Shows that closed this week stay at the end. Capped so the row stays quick with hundreds of listings.
 */
function loggableShows(exhibitions: Exhibition[], at: { lat: number; lng: number }) {
  const ok = exhibitions.filter((e) => !isClosed(e) || isJustClosed(e));
  const km = (e: Exhibition) => {
    const v = venueById[e.venueId];
    return v.lat == null || v.lng == null ? Infinity : distanceKm(at, v);
  };
  const rank = (id: string) => (logHighlights.includes(id) ? logHighlights.indexOf(id) : logHighlights.length);
  const near = ok.filter((e) => km(e) <= NEARBY_KM && !isClosed(e)).sort((a, b) => rank(a.id) - rank(b.id) || km(a) - km(b));
  const nearIds = new Set(near.map((e) => e.id));
  const rest = ok.filter((e) => !nearIds.has(e.id)).map((e, i) => ({ e, i }))
    .sort((a, b) => Number(isClosed(a.e)) - Number(isClosed(b.e)) || rank(a.e.id) - rank(b.e.id) || a.i - b.i).map(({ e }) => e);
  return [...near, ...rest].slice(0, NEARBY_SHOWS);
}

const artistsOf = (id: string) => [...new Set(exhibitionById[id].artworkIds.map((a) => artworkById[a].artist))].join(', ');

/**
 * Pick the show being logged. Search by show, gallery or museum, or artist; once chosen it
 * collapses to a card with the photo that will be saved with the post.
 */
export function ShowPicker({ value, onChange, photoNote }: { value?: string; onChange: (id: string | undefined) => void; photoNote?: string }) {
  const { catalog: exhibitions } = useStore();
  const { location } = useUserLocation();
  const suggestions = useMemo(() => loggableShows(exhibitions, location), [exhibitions, location]);
  const [query, setQuery] = useState('');
  const [adding, setAdding] = useState(false);
  const q = query.trim().toLowerCase();
  const matches = q ? exhibitions.filter((e) => showHaystack(e.id).includes(q)) : [];

  if (value && exhibitionById[value]) {
    const e = exhibitionById[value];
    const venue = venueById[e.venueId];
    return (
      <View style={styles.selected}>
        <ArtImage artwork={artworkById[e.artworkIds[0]]} style={styles.selectedArt} />
        <View style={styles.selectedBody}>
          <Text style={styles.selectedTitle}>{e.title}</Text>
          <Text style={styles.meta}>
            {venue.name} · {venue.city}
          </Text>
          <Text style={styles.meta}>{exhibitionDates(e)}</Text>
          {e.userAdded && <Text style={styles.pending}>Added by you · pending review</Text>}
          {photoNote && (
            <View style={styles.photoNote}>
              <Ionicons name="image-outline" size={14} color={colors.iris700} />
              <Text style={styles.photoNoteText}>{photoNote}</Text>
            </View>
          )}
        </View>
        <Pressable onPress={() => onChange(undefined)} hitSlop={10} style={styles.change} accessibilityRole="button" accessibilityLabel="Choose a different show">
          <Text style={styles.changeText}>Change</Text>
        </Pressable>
      </View>
    );
  }

  const choose = (id: string) => {
    haptics.tap();
    setQuery('');
    onChange(id);
  };

  if (adding) {
    return (
      <AddShowForm
        initialTitle={query.trim()}
        onCancel={() => setAdding(false)}
        onAdded={(id) => {
          setAdding(false);
          choose(id);
        }}
      />
    );
  }

  const addLink = (
    <Pressable onPress={() => setAdding(true)} style={styles.addLink} accessibilityRole="button">
      <Ionicons name="add-circle-outline" size={18} color={colors.iris700} />
      <Text style={styles.addLinkText}>Add a show</Text>
    </Pressable>
  );

  return (
    <View>
      <View style={styles.search}>
        <Ionicons name="search" size={17} color={colors.iris500} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search by show, gallery, or artist"
          placeholderTextColor={colors.muted}
          style={styles.input}
          returnKeyType="search"
          accessibilityLabel="Search for a show"
        />
        {!!query && (
          <Pressable onPress={() => setQuery('')} hitSlop={10} accessibilityLabel="Clear show search">
            <Ionicons name="close-circle" size={18} color={colors.iris300} />
          </Pressable>
        )}
      </View>

      {q ? (
        <View style={styles.results}>
          {matches.map((e) => {
            const venue = venueById[e.venueId];
            return (
              <Pressable key={e.id} style={({ pressed }) => [styles.result, pressed && { backgroundColor: colors.iris50 }]} onPress={() => choose(e.id)} accessibilityRole="button">
                <ArtImage artwork={artworkById[e.artworkIds[0]]} style={styles.resultArt} />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={styles.resultTitle} numberOfLines={1}>
                    {e.title}
                  </Text>
                  <Text style={styles.meta} numberOfLines={1}>
                    {venue.name} · {venue.city}
                  </Text>
                  <Text style={styles.meta} numberOfLines={1}>
                    {artistsOf(e.id)}
                  </Text>
                </View>
              </Pressable>
            );
          })}
          {matches.length === 0 && <Text style={styles.empty}>No shows match “{query.trim()}”. Try the artist’s last name or the gallery’s name.</Text>}
          {addLink}
        </View>
      ) : (
        <>
          <Text style={styles.suggestHead}>On view now</Text>
          <FlatList horizontal data={suggestions} showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16 }} contentContainerStyle={{ gap: 10, paddingHorizontal: 16 }}
            renderItem={({ item: e }) => (
              <Pressable key={e.id} onPress={() => choose(e.id)} style={styles.card} accessibilityRole="button" accessibilityLabel={`${e.title} at ${venueById[e.venueId].name}`}>
                <ArtImage artwork={artworkById[e.artworkIds[0]]} style={styles.cardArt} />
                <Text style={styles.cardTitle} numberOfLines={2}>
                  {e.title}
                </Text>
                <Text style={styles.cardMeta} numberOfLines={1}>
                  {venueById[e.venueId].name}
                </Text>
                {isClosed(e) ? (
                  <Text style={[styles.cardMeta, styles.justClosed]} numberOfLines={1}>
                    Just closed
                  </Text>
                ) : (
                  <Text style={styles.cardMeta} numberOfLines={1}>
                    {[...new Set(e.artworkIds.map((a) => shortArtist(artworkById[a].artist)))].join(' & ')}
                  </Text>
                )}
              </Pressable>
            )}
          />
          {addLink}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  search: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.white, borderRadius: radius.pill, paddingHorizontal: 14, borderWidth: 1, borderColor: colors.line },
  input: { flex: 1, minWidth: 0, paddingVertical: 11, color: colors.ink, fontSize: 15, ...noWebOutline },
  results: { marginTop: 8, backgroundColor: colors.white, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, overflow: 'hidden' },
  result: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, borderBottomWidth: 1, borderBottomColor: colors.line },
  resultArt: { width: 48, height: 48, borderRadius: 8 },
  resultTitle: { fontWeight: '700', color: colors.ink, fontSize: 14 },
  meta: { color: colors.muted, fontSize: 12, marginTop: 1 },
  justClosed: { color: colors.goldInk, fontWeight: '700' },
  empty: { color: colors.muted, fontSize: 13, padding: 14, lineHeight: 19 },
  suggestHead: { color: colors.muted, fontSize: 12, fontWeight: '700', marginTop: 12, marginBottom: 8 },
  card: { width: 132, backgroundColor: colors.white, borderRadius: radius.md, padding: 8, borderWidth: 1, borderColor: colors.line },
  cardArt: { width: '100%', height: 84, borderRadius: 8 },
  cardTitle: { fontWeight: '700', fontSize: 12, color: colors.ink, marginTop: 6, minHeight: 30 },
  cardMeta: { fontSize: 11, color: colors.muted },
  selected: { flexDirection: 'row', gap: 12, backgroundColor: colors.white, borderRadius: radius.md, padding: 10, borderWidth: 2, borderColor: colors.iris500 },
  selectedArt: { width: 84, height: 104, borderRadius: 8 },
  selectedBody: { flex: 1, minWidth: 0 },
  selectedTitle: { fontFamily: fonts.serif, fontWeight: '700', fontSize: 16, color: colors.ink },
  pending: { color: colors.goldInk, fontSize: 11, fontWeight: '700', marginTop: 4 },
  photoNote: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 8 },
  photoNoteText: { flex: 1, color: colors.iris700, fontSize: 11, fontWeight: '600' },
  addLink: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, paddingHorizontal: 12 },
  addLinkText: { color: colors.iris700, fontWeight: '700', fontSize: 14 },
  change: { alignSelf: 'flex-start', minHeight: 32, justifyContent: 'center' },
  changeText: { color: colors.iris700, fontWeight: '800', fontSize: 13 },
});
