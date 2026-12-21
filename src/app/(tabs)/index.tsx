import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { collection, getCountFromServer, query, where } from 'firebase/firestore';
import { Href, router } from 'expo-router';
import { ReactNode, useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ArtImage } from '../../components/ArtImage';
import { ClosingSoonBadge, goldFrame } from '../../components/ClosingSoon';
import { ReasonChips } from '../../components/ReasonChips';
import { InviteButton } from '../../components/InviteButton';
import { Avatar } from '../../components/ui';
import { ourPicks } from '../../data/seed';
import { Post, VERDICTS } from '../../data/types';
import { db } from '../../firebase';
import { buildFeatured, FeaturedItem, formatDistance } from '../../featured';
import { useToggleWant } from '../../hooks/useActions';
import { useUserLocation } from '../../hooks/useUserLocation';
import { artworkById, coverPhoto, exhibitionById, exhibitionDates, isClosingSoon, postVenueName, postWork, shortArtist, timeAgo, userOf, useStore, venueById } from '../../store';
import { colors, fonts, radius, shadow } from '../../theme';

/** Each Home row previews a few tiles; its chevron opens the full list. */
const TILES_PER_ROW = 3;

/** 1280 → "1.3k" so counts fit the tile footer. */
const compactCount = (n: number) => (n < 1000 ? `${n}` : `${(n / 1000).toFixed(n < 10000 ? 1 : 0).replace(/\.0$/, '')}k`);

function Section({ title, subtitle, href, children }: { title: string; subtitle: ReactNode; href: Href; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <Pressable style={styles.sectionHead} onPress={() => router.push(href)} accessibilityRole="button" accessibilityLabel={`${title}, see all`}>
        <View style={{ flex: 1 }}>
          <Text style={styles.sectionTitle}>{title}</Text>
          <Text style={styles.sectionSub}>{subtitle}</Text>
        </View>
        <Ionicons name="chevron-forward" size={22} color={colors.iris400} />
      </Pressable>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row} decelerationRate="fast">
        {children}
      </ScrollView>
    </View>
  );
}

/** Card tile: who saw what and where, the artwork, then activity. */
function FriendTile({ post }: { post: Post }) {
  const user = userOf(post.userId);
  const artwork = artworkById[post.artworkId];
  const work = postWork(post);
  const verdict = VERDICTS.find((v) => v.key === post.verdict);
  const reactions = Object.values(post.reactions).reduce((a, b) => a + b, 0);
  const exhibition = exhibitionById[post.exhibitionId];
  const first = user.name.split(' ')[0];
  const action = post.status === 'want' ? 'wants to see' : 'saw';

  return (
    <Pressable
      style={[styles.friendTile, isClosingSoon(exhibition) && goldFrame]}
      onPress={() => router.push(`/post/${post.id}`)}
      accessibilityRole="button"
      accessibilityLabel={`${user.name} ${action} ${work.artist} at ${postVenueName(post)}.${verdict ? ` ${verdict.label}.` : ''} ${reactions} reactions, ${post.comments.length} comments, ${timeAgo(post.createdAt)} ago.`}
    >
      <View style={styles.friendHeader}>
        <View style={styles.friendWho}>
          <Avatar user={user} size={24} />
          <Text style={styles.friendTitle} numberOfLines={2}>
            <Text style={styles.friendStrong}>{first}</Text> {action}{' '}
            {/* Non-breaking space keeps "Van Gogh" together. */}
            <Text style={styles.friendStrong}>{shortArtist(work.artist).replace(/ /g, '\u00a0')}</Text>
          </Text>
        </View>
        <Text style={styles.friendVenue} numberOfLines={1}>
          at {postVenueName(post)}
        </Text>
      </View>
      <View style={[styles.friendArt, { backgroundColor: artwork.palette[0] }]}>
        <ArtImage artwork={artwork} photo={coverPhoto(post)} style={StyleSheet.absoluteFill} />
        <ClosingSoonBadge exhibition={exhibition} compact style={styles.friendBadge} />
      </View>
      <View style={styles.friendFooter}>
        <Text style={styles.friendStat}>{post.status === 'want' ? '🔖' : (verdict?.emoji ?? '')}</Text>
        <Text style={styles.friendStat}>❤️ {compactCount(reactions)}</Text>
        <Text style={styles.friendStat}>💬 {compactCount(post.comments.length)}</Text>
        <Text style={[styles.friendStat, styles.friendTime]}>{timeAgo(post.createdAt)}</Text>
      </View>
    </Pressable>
  );
}

/** Wider editorial tile for an editor's pick, washed in the lead painting's colors. */
function PickTile({ exhibitionId, label, note }: { exhibitionId: string; label: string; note: string }) {
  const { wantToSee, posts } = useStore();
  const toggleWant = useToggleWant();
  const exhibition = exhibitionById[exhibitionId];
  const venue = venueById[exhibition.venueId];
  const artwork = artworkById[exhibition.artworkIds[0]];
  const saved = wantToSee.has(exhibitionId);
  const [logs, setLogs] = useState(0);
  const loadedCount = posts.filter((p) => p.exhibitionId === exhibitionId).length;
  useEffect(() => {
    let active = true;
    getCountFromServer(query(collection(db, 'posts'), where('exhibitionId', '==', exhibitionId)))
      .then((snapshot) => { if (active) setLogs(snapshot.data().count); })
      .catch(() => {});
    return () => { active = false; };
  }, [exhibitionId, loadedCount]);

  return (
    <Pressable style={[styles.pickTile, shadow, isClosingSoon(exhibition) && goldFrame]} onPress={() => router.push(`/exhibition/${exhibitionId}`)} accessibilityRole="button" accessibilityLabel={`${label}: ${exhibition.title}`}>
      <ArtImage artwork={artwork} style={StyleSheet.absoluteFill} />
      <LinearGradient colors={['transparent', `${artwork.palette[0]}cc`, colors.iris950]} locations={[0.25, 0.65, 1]} style={StyleSheet.absoluteFill} />
      <View style={styles.pickTop}>
        <View style={styles.label}>
          <Text style={styles.labelText}>{label}</Text>
        </View>
        <Pressable
          onPress={() => toggleWant(exhibitionId)}
          hitSlop={10}
          style={[styles.save, saved && { backgroundColor: colors.beard }]}
          accessibilityLabel={saved ? 'Remove from Want to see' : 'Add to Want to see'}
        >
          <Ionicons name={saved ? 'bookmark' : 'bookmark-outline'} size={16} color={saved ? colors.iris950 : colors.white} />
        </Pressable>
      </View>
      <View style={styles.pickBody}>
        <ClosingSoonBadge exhibition={exhibition} style={{ marginBottom: 8 }} />
        <Text style={styles.pickKicker} numberOfLines={1}>
          {venue.name.toUpperCase()} · {venue.city.toUpperCase()}
        </Text>
        <Text style={styles.pickTitle} numberOfLines={2}>
          {exhibition.title}
        </Text>
        <Text style={styles.pickNote} numberOfLines={1}>
          {note}
        </Text>
        <View style={styles.pickFoot}>
          <Text style={styles.pickDates}>{exhibitionDates(exhibition)}</Text>
          {logs > 0 && (
            <Text style={styles.pickDates}>
              {logs} {logs === 1 ? 'log' : 'logs'}
            </Text>
          )}
        </View>
      </View>
    </Pressable>
  );
}

/** Card tile for the personalized Featured row: why it's here (nearby, your taste) up front. */
function FeaturedTile({ item }: { item: FeaturedItem }) {
  const { exhibition, km } = item;
  const venue = venueById[exhibition.venueId];
  const artwork = artworkById[exhibition.artworkIds[0]];

  return (
    <Pressable style={[styles.featTile, isClosingSoon(exhibition) && goldFrame]} onPress={() => router.push(`/exhibition/${exhibition.id}`)} accessibilityRole="button" accessibilityLabel={exhibition.title}>
      <View>
        <ArtImage artwork={artwork} style={styles.featArt} />
        <ClosingSoonBadge exhibition={exhibition} style={styles.featBadge} />
      </View>
      <View style={styles.featBody}>
        <View style={styles.reasons}>
          <ReasonChips item={item} />
        </View>
        <Text style={styles.featTitle} numberOfLines={2}>
          {exhibition.title}
        </Text>
        <Text style={styles.featMeta} numberOfLines={1}>
          {venue.name} · {formatDistance(km)}
        </Text>
        <Text style={styles.featMeta} numberOfLines={1}>
          {exhibitionDates(exhibition)}
        </Text>
      </View>
    </Pressable>
  );
}

export default function Home() {
  const insets = useSafeAreaInsets();
  const { posts, following, friendPage, me, catalog } = useStore();
  const { location, request } = useUserLocation();
  const featured = useMemo(() => buildFeatured(catalog, posts, location, TILES_PER_ROW, me), [posts, location, catalog, me]);

  const friendPosts = useMemo(() => posts.filter((p) => friendPage.has(p.id)).sort((a, b) => b.createdAt.localeCompare(a.createdAt)), [posts, friendPage]);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.iris50 }} contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: 32 }}>
      <View style={styles.topBar}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <LinearGradient colors={[colors.iris500, colors.iris800]} style={styles.logo}>
            <View style={styles.logoBeard} />
          </LinearGradient>
          <Text style={styles.wordmark} accessibilityRole="header">
            Iris
          </Text>
        </View>
      </View>

      <Section title="From your friends" subtitle="What the people you follow saw lately" href="/feed/friends">
        {friendPosts.slice(0, TILES_PER_ROW).map((p) => (
          <FriendTile key={p.id} post={p} />
        ))}
        {friendPosts.length === 0 && (
          <View style={styles.findFriends}>
            <Text style={styles.findText}>{following.size ? 'The people you follow haven’t logged a visit yet.' : 'Follow friends to see the art they’re seeing.'}</Text>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Pressable style={styles.findBtn} onPress={() => router.push('/search')} accessibilityRole="button">
                <Text style={styles.findBtnText}>Find friends</Text>
              </Pressable>
              <InviteButton compact />
            </View>
          </View>
        )}
      </Section>

      <Section
        title="Featured"
        href="/browse/featured"
        subtitle={
          location.source === 'device' ? (
            'Near you and picked for your taste'
          ) : (
            <Text>
              Near {location.label} and picked for your taste ·{' '}
              <Text style={styles.useLocation} onPress={request}>
                Use my location
              </Text>
            </Text>
          )
        }
      >
        {featured.map((item) => (
          <FeaturedTile key={item.exhibition.id} item={item} />
        ))}
      </Section>

      <Section title="Our picks" subtitle="Shows our editors and galleries are excited about" href="/browse/picks">
        {ourPicks.slice(0, TILES_PER_ROW).map((f) => (
          <PickTile key={f.exhibitionId} {...f} />
        ))}
      </Section>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 6 },
  logo: { width: 30, height: 30, borderRadius: 15, borderTopRightRadius: 4, alignItems: 'center', justifyContent: 'center' },
  logoBeard: { width: 6, height: 12, borderRadius: 3, backgroundColor: colors.beard },
  wordmark: { fontFamily: fonts.serif, fontSize: 30, fontWeight: '700', color: colors.iris900, letterSpacing: 0.5 },

  section: { marginTop: 22 },
  sectionHead: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, marginBottom: 12 },
  sectionTitle: { fontFamily: fonts.serif, fontSize: 23, fontWeight: '700', color: colors.ink },
  sectionSub: { color: colors.muted, fontSize: 13, marginTop: 2 },
  row: { paddingHorizontal: 16, gap: 12, paddingBottom: 8 },
  empty: { color: colors.muted, paddingVertical: 30 },
  findFriends: { width: 320, maxWidth: '100%', backgroundColor: colors.white, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line, padding: 16, gap: 12 },
  findText: { color: colors.ink, fontSize: 15, lineHeight: 21 },
  findBtn: { borderWidth: 1.5, borderColor: colors.iris700, borderRadius: radius.pill, paddingHorizontal: 16, minHeight: 40, justifyContent: 'center' },
  findBtnText: { color: colors.iris700, fontWeight: '800' },
  useLocation: { color: colors.iris700, fontWeight: '700', textDecorationLine: 'underline' },

  friendTile: { width: 148, backgroundColor: colors.white, borderRadius: radius.md, overflow: 'hidden', borderWidth: 1, borderColor: colors.line },
  friendHeader: { paddingHorizontal: 8, paddingTop: 8, paddingBottom: 7 },
  friendWho: { flexDirection: 'row', gap: 7 },
  // Two lines reserved so photos line up across tiles.
  friendTitle: { flex: 1, minWidth: 0, color: colors.ink, fontSize: 12, lineHeight: 16, minHeight: 32 },
  friendStrong: { fontWeight: '800' },
  friendVenue: { color: colors.muted, fontSize: 11, marginTop: 3 },
  friendArt: { width: '100%', height: 150 },
  friendBadge: { position: 'absolute', top: 6, left: 6 },
  friendFooter: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 8, paddingVertical: 7 },
  friendStat: { color: colors.iris800, fontSize: 12, fontWeight: '700' },
  friendTime: { marginLeft: 'auto', color: colors.muted, fontWeight: '600' },

  pickTile: { width: 256, height: 290, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: colors.iris800, justifyContent: 'space-between', marginBottom: 6 },
  pickTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 12 },
  label: { backgroundColor: 'rgba(255,255,255,0.92)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill },
  labelText: { color: colors.iris800, fontWeight: '800', fontSize: 11, letterSpacing: 0.6, textTransform: 'uppercase' },
  save: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(30,16,54,0.55)' },
  pickBody: { padding: 14 },
  pickKicker: { color: colors.beardSoft, fontSize: 10, fontWeight: '800', letterSpacing: 1.1 },
  pickTitle: { color: colors.white, fontFamily: fonts.serif, fontSize: 21, fontWeight: '700', marginTop: 4 },
  pickNote: { color: 'rgba(255,255,255,0.88)', fontSize: 13, marginTop: 4 },
  pickFoot: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 10, paddingTop: 8, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: 'rgba(255,255,255,0.35)' },
  pickDates: { color: colors.white, fontSize: 12, fontWeight: '600' },

  featTile: { width: 232, backgroundColor: colors.white, borderRadius: radius.lg, overflow: 'hidden', borderWidth: 1, borderColor: colors.line },
  featArt: { width: '100%', height: 132 },
  featBadge: { position: 'absolute', left: 10, bottom: 10 },
  featBody: { padding: 12, gap: 3 },
  reasons: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 4 },
  featTitle: { fontFamily: fonts.serif, fontSize: 17, fontWeight: '700', color: colors.ink, minHeight: 44 },
  featMeta: { color: colors.muted, fontSize: 12 },
});
