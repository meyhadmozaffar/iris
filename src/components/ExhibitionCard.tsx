import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Exhibition } from '../data/types';
import { useToggleWant } from '../hooks/useActions';
import { artworkById, exhibitionDates, isClosingSoon, useStore, venueById } from '../store';
import { colors, fonts, radius, shadow } from '../theme';
import { ShowImage } from './ArtImage';
import { ClosingSoonBadge, goldFrame } from './ClosingSoon';

/** Full-width card for the Our picks and Featured feeds, mirroring PostCard's layout. */
export function ExhibitionCard({ exhibition, chips, note, distance }: { exhibition: Exhibition; chips?: ReactNode; note?: string; distance?: string }) {
  const { wantToSee, posts } = useStore();
  const toggleWant = useToggleWant();
  const venue = venueById[exhibition.venueId];
  const artwork = artworkById[exhibition.artworkIds[0]];
  const saved = wantToSee.has(exhibition.id);
  const logs = posts.filter((p) => p.exhibitionId === exhibition.id).length;

  return (
    <View style={[styles.card, isClosingSoon(exhibition) && goldFrame]}>
      {chips && <View style={styles.chips}>{chips}</View>}
      <Pressable onPress={() => router.push(`/exhibition/${exhibition.id}`)} accessibilityRole="button" accessibilityLabel={`Open ${exhibition.title}`}>
        <ShowImage exhibition={exhibition} style={[styles.image, { aspectRatio: Math.max(artwork.aspect, 0.9) }]} />
        <ClosingSoonBadge exhibition={exhibition} style={styles.badge} />
        <View style={styles.venuePill}>
          <Ionicons name="location" size={12} color={colors.white} />
          <Text style={styles.venuePillText}>
            {venue.name} · {venue.city}
            {distance ? ` · ${distance}` : ''}
          </Text>
        </View>
      </Pressable>
      <View style={styles.body}>
        <Text style={styles.title}>{exhibition.title}</Text>
        <Text style={styles.meta}>
          {exhibitionDates(exhibition)}
          {logs > 0 ? ` · ${logs} ${logs === 1 ? 'log' : 'logs'}` : ''}
        </Text>
        <Text style={styles.blurb}>{note ?? exhibition.blurb}</Text>
        <View style={styles.actions}>
          <Pressable style={[styles.btn, saved && styles.btnOn]} onPress={() => toggleWant(exhibition.id)} accessibilityRole="button">
            <Ionicons name={saved ? 'bookmark' : 'bookmark-outline'} size={16} color={saved ? colors.white : colors.iris700} />
            <Text style={[styles.btnText, saved && { color: colors.white }]}>{saved ? 'On your list' : 'Want to see'}</Text>
          </Pressable>
          <Pressable style={[styles.btn, styles.btnLog]} onPress={() => router.push({ pathname: '/log', params: { exhibitionId: exhibition.id } })} accessibilityRole="button">
            <Ionicons name="checkmark-circle" size={16} color={colors.iris950} />
            <Text style={[styles.btnText, { color: colors.iris950 }]}>Log a visit</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.white, borderRadius: radius.lg, marginBottom: 18, overflow: 'hidden', ...shadow },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, padding: 12 },
  image: { width: '100%', maxHeight: 420 },
  badge: { position: 'absolute', top: 10, left: 10 },
  venuePill: { position: 'absolute', left: 10, bottom: 10, right: 10, alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(30, 16, 54, 0.72)', paddingHorizontal: 10, paddingVertical: 5, borderRadius: radius.pill },
  venuePillText: { color: colors.white, fontSize: 12, fontWeight: '600', flexShrink: 1 },
  body: { padding: 14, paddingTop: 12 },
  title: { fontFamily: fonts.serif, fontSize: 21, fontWeight: '700', color: colors.ink },
  meta: { color: colors.muted, fontSize: 13, marginTop: 4 },
  blurb: { color: colors.ink, fontSize: 15, lineHeight: 21, marginTop: 8 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 14 },
  btn: { flex: 1, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', minHeight: 44, borderRadius: radius.pill, borderWidth: 1.5, borderColor: colors.iris700 },
  btnOn: { backgroundColor: colors.iris700 },
  btnLog: { backgroundColor: colors.beard, borderColor: colors.beard },
  btnText: { fontWeight: '800', color: colors.iris700 },
});
