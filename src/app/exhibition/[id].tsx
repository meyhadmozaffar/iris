import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { CityStamp } from '../../components/CityStamp';
import { ArtImage, showPhotos } from '../../components/ArtImage';
import { ClosingSoonBadge } from '../../components/ClosingSoon';
import { FriendsWhoWant, PlanCard, PlanSheet } from '../../components/Plans';
import { PostCard } from '../../components/PostCard';
import { Chip } from '../../components/ui';
import { useToggleWant } from '../../hooks/useActions';
import { usePlans } from '../../plans';
import { artworkById, exhibitionById, exhibitionDates, isClosed, usePostScope, useStore, venueById } from '../../store';
import { colors, fonts, radius } from '../../theme';

export default function ExhibitionDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { posts, me, users, wantToSee } = useStore();
  usePostScope('exhibition', id);
  const toggleWant = useToggleWant();
  const { plans } = usePlans();
  const [planning, setPlanning] = useState(false);
  const exhibition = exhibitionById[id];
  if (!exhibition) return <Text style={{ padding: 40 }}>Exhibition not found.</Text>;

  const venue = venueById[exhibition.venueId];
  const related = posts.filter((p) => p.exhibitionId === id);
  const saved = wantToSee.has(id);
  const showPlans = plans.filter((p) => p.exhibitionId === id);
  const standIns = exhibition.artworkIds.every((aid) => artworkById[aid]?.standIn);
  const visitorPhotos = showPhotos(posts, id, true).slice(0, 8);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.iris50 }} contentContainerStyle={{ paddingBottom: 30 }}>
      <View style={styles.hero}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingHorizontal: 16 }}>
          {/* Listed shows (no public-domain works): the gallery's image if there is one, else a poster per artist. */}
          {(exhibition.image && standIns ? exhibition.artworkIds.slice(0, 1) : exhibition.artworkIds).map((aid) => {
            const a = artworkById[aid];
            const aspect = exhibition.image && standIns ? 4 / 3 : a.aspect;
            return <ArtImage key={aid} artwork={a} style={{ height: 200, aspectRatio: aspect, borderRadius: 6 }} />;
          })}
          {/* Then what visitors photographed, newest first. */}
          {visitorPhotos.map((photo) => (
            <ArtImage key={photo.uri} artwork={artworkById[exhibition.artworkIds[0]]} photo={photo} style={{ height: 200, aspectRatio: Math.min(Math.max(photo.width / photo.height, 0.6), 1.8), borderRadius: 6 }} />
          ))}
        </ScrollView>
        {exhibition.image && standIns && (
          <Pressable
            onPress={exhibition.imageLink ? () => Linking.openURL(exhibition.imageLink!) : undefined}
            disabled={!exhibition.imageLink}
            style={styles.credit}
            accessibilityRole={exhibition.imageLink ? 'link' : undefined}
          >
            <Text style={styles.creditText}>
              Image courtesy {venue.name}
              {exhibition.imageLink ? <Text style={styles.creditLink}> · View on their site</Text> : null}
            </Text>
          </Pressable>
        )}
      </View>
      <View style={{ padding: 16 }}>
        <Text style={styles.kicker}>
          {exhibitionDates(exhibition)}
        </Text>
        <ClosingSoonBadge exhibition={exhibition} style={{ marginTop: 8 }} />
        {isClosed(exhibition) && <Text style={styles.closed}>This show has closed. You can still log a visit.</Text>}
        <Text style={styles.title}>{exhibition.title}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <CityStamp city={venue.city} size={22} />
          <Text style={[styles.venue, { flexShrink: 1 }]}>
            {venue.name}, {venue.city}
          </Text>
        </View>
        <Text style={styles.blurb}>{exhibition.blurb}</Text>
        {exhibition.source && (
          <Pressable onPress={() => Linking.openURL(exhibition.source!)} style={styles.source} accessibilityRole="link">
            <Ionicons name="open-outline" size={14} color={colors.iris700} />
            <Text style={styles.sourceText}>Details on Artforum Artguide</Text>
          </Pressable>
        )}
        <View style={styles.tags}>
          {exhibition.tags.map((t) => (
            <Chip key={t} label={`#${t}`} onPress={() => router.push({ pathname: '/search', params: { q: t } })} />
          ))}
        </View>
        <View style={styles.actions}>
          {!isClosed(exhibition) && (
            <Pressable style={[styles.btn, saved && styles.btnOn]} onPress={() => toggleWant(id)} accessibilityRole="button">
              <Ionicons name={saved ? 'bookmark' : 'bookmark-outline'} size={16} color={saved ? colors.white : colors.iris700} />
              <Text style={[styles.btnText, saved && { color: colors.white }]}>{saved ? 'On your list' : 'Want to see'}</Text>
            </Pressable>
          )}
          <Pressable style={[styles.btn, { backgroundColor: colors.beard, borderColor: colors.beard }]} onPress={() => router.push({ pathname: '/log', params: { exhibitionId: id } })} accessibilityRole="button">
            <Ionicons name="checkmark-circle" size={16} color={colors.iris950} />
            <Text style={[styles.btnText, { color: colors.iris950 }]}>Log a visit</Text>
          </Pressable>
        </View>
        <FriendsWhoWant exhibitionId={id} />

        {!isClosed(exhibition) && (
          <>
            <View style={styles.sectionRow}>
              <Text style={[styles.section, { marginTop: 0, marginBottom: 0 }]}>Plans</Text>
              <Pressable onPress={() => setPlanning(true)} style={styles.planBtn} accessibilityRole="button">
                <Ionicons name="calendar-outline" size={15} color={colors.iris700} />
                <Text style={styles.planBtnText}>Plan a visit</Text>
              </Pressable>
            </View>
            {showPlans.map((p) => <PlanCard key={p.id} plan={p} />)}
            {showPlans.length === 0 && <Text style={styles.empty}>No plans yet. Pick a day and invite friends who want to go.</Text>}
            {planning && <PlanSheet exhibitionId={id} visible onClose={() => setPlanning(false)} />}
          </>
        )}

        <Text style={styles.section}>Visits ({related.length})</Text>
        {related.map((p) => (
          <PostCard me={me} users={users} key={p.id} post={p} />
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  credit: { paddingHorizontal: 16, paddingTop: 8 },
  creditText: { color: colors.muted, fontSize: 12 },
  creditLink: { color: colors.iris700, fontWeight: '700' },
  hero: { paddingVertical: 24 },
  kicker: { color: colors.iris600, fontWeight: '800', fontSize: 13 },
  closed: { marginTop: 8, color: colors.muted, fontWeight: '600' },
  title: { fontFamily: fonts.serif, fontSize: 28, fontWeight: '700', color: colors.ink, marginTop: 6 },
  venue: { color: colors.muted, marginTop: 4, fontSize: 15 },
  source: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 10, alignSelf: 'flex-start' },
  sourceText: { color: colors.iris700, fontWeight: '700', fontSize: 14 },
  blurb: { color: colors.ink, marginTop: 12, fontSize: 15, lineHeight: 22 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 14 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 18 },
  btn: { flex: 1, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', paddingVertical: 12, borderRadius: radius.pill, borderWidth: 1.5, borderColor: colors.iris700 },
  btnOn: { backgroundColor: colors.iris700 },
  btnText: { fontWeight: '800', color: colors.iris700 },
  sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 28, marginBottom: 12 },
  planBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, borderWidth: 1.5, borderColor: colors.iris700, borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 6 },
  planBtnText: { color: colors.iris700, fontWeight: '800', fontSize: 13 },
  empty: { color: colors.muted, fontSize: 14 },
  section: { fontFamily: fonts.serif, fontSize: 20, fontWeight: '700', color: colors.ink, marginTop: 28, marginBottom: 12 },
});
