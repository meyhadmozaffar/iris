import { Ionicons } from '@expo/vector-icons';
import { collection, getCountFromServer, query, where } from 'firebase/firestore';
import { Href, router } from 'expo-router';
import { ReactNode, useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ArtImage, ShowImage } from '../../components/ArtImage';
import { ClosingSoonBadge, goldFrame } from '../../components/ClosingSoon';
import { ReasonChips } from '../../components/ReasonChips';
import { InviteButton } from '../../components/InviteButton';
import { LogReminderCard, PlanCard, usePlansToLog } from '../../components/Plans';
import { rsvpOf, usePlans } from '../../plans';
import { Avatar } from '../../components/ui';
import { ourPicks } from '../../data/seed';
import { ReactionGlyph } from '../../components/ArtEmoji';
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

function Section({ title, action, href, children }: { title: string; action?: ReactNode; href: Href; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <Pressable style={styles.sectionHead} onPress={() => router.push(href)} accessibilityRole="button" accessibilityLabel={`${title}, see all`}>
        <View style={{ flex: 1 }}>
          <Text style={styles.sectionTitle}>{title}</Text>
        </View>
        <Ionicons name="chevron-forward" size={22} color={colors.iris400} />
      </Pressable>
      {action}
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
  // The emojis people actually picked, most used first.
  const topReactions = Object.keys(post.reactions).filter((k) => post.reactions[k] > 0).sort((a, b) => post.reactions[b] - post.reactions[a]).slice(0, 3);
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
        {post.status === 'want' ? (
          <Ionicons name="bookmark-outline" size={14} color={colors.iris800} />
        ) : verdict && <Text style={styles.friendStat}>{verdict.emoji}</Text>}
        <View style={styles.reactionStat}>
          {topReactions.length ? topReactions.map((k) => <ReactionGlyph key={k} rkey={k} size={13} />) : <Ionicons name="happy-outline" size={13} color={colors.iris800} />}
          <Text style={styles.friendStat}> {compactCount(reactions)}</Text>
        </View>
        <Text style={styles.friendStat}><Ionicons name="chatbubble-outline" size={13} /> {compactCount(post.comments.length)}</Text>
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
      <ShowImage exhibition={exhibition} style={StyleSheet.absoluteFill} />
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
          {venue.name} · {venue.city}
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

  return (
    <Pressable style={[styles.featTile, isClosingSoon(exhibition) && goldFrame]} onPress={() => router.push(`/exhibition/${exhibition.id}`)} accessibilityRole="button" accessibilityLabel={exhibition.title}>
      <View>
        <ShowImage exhibition={exhibition} style={styles.featArt} />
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
  const { posts, friendPage, me, catalog } = useStore();
  const { plans } = usePlans();
  // Plans you're going to, might go to, or haven't answered yet (not ones you said no to).
  const { toLog, dismiss } = usePlansToLog();
  const myPlans = plans.filter((p) => (rsvpOf(p, me) ?? (p.invited.includes(me) ? 'invited' : null)) && rsvpOf(p, me) !== 'no');
  const { location, request } = useUserLocation();
  const featured = useMemo(() => buildFeatured(catalog, posts, location, TILES_PER_ROW, me), [posts, location, catalog, me]);

  const friendPosts = useMemo(() => posts.filter((p) => friendPage.has(p.id)).sort((a, b) => b.createdAt.localeCompare(a.createdAt)), [posts, friendPage]);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.iris50 }} contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: 32 }}>
      <View style={styles.topBar}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <View style={styles.logo}>
            <View style={styles.logoBeard} />
          </View>
          <Text style={styles.wordmark} accessibilityRole="header">
            Iris
          </Text>
        </View>
      </View>

      {myPlans.length + toLog.length > 0 && (
        <View style={styles.section}>
          <View style={styles.sectionHead}>
            <Text style={styles.sectionTitle}>Your plans</Text>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
            {toLog.map((p) => (
              <View key={`log-${p.id}`} style={{ width: 280 }}>
                <LogReminderCard plan={p} onDismiss={() => dismiss(p.id)} />
              </View>
            ))}
            {myPlans.map((p) => (
              <View key={p.id} style={{ width: 280 }}>
                <PlanCard plan={p} showTitle />
              </View>
            ))}
          </ScrollView>
        </View>
      )}

      <Section title="From friends" href="/feed/friends">
        {friendPosts.slice(0, TILES_PER_ROW).map((p) => (
          <FriendTile key={p.id} post={p} />
        ))}
        {friendPosts.length === 0 && (
          <View style={styles.findFriends}>
            <Text style={styles.findText}>No recent visits.</Text>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Pressable style={styles.findBtn} onPress={() => router.push('/friends')} accessibilityRole="button">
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
        action={location.source === 'default' && (
          <View style={styles.locationRow}>
            <Text style={styles.locationLabel}>{location.label}</Text>
            <Pressable onPress={request} accessibilityRole="button" hitSlop={6}>
              <Text style={styles.useLocation}>Use my location</Text>
            </Pressable>
          </View>
        )}
      >
        {featured.map((item) => (
          <FeaturedTile key={item.exhibition.id} item={item} />
        ))}
      </Section>

      <Section title="Our picks" href="/browse/picks">
        {ourPicks.slice(0, TILES_PER_ROW).map((f) => (
          <PickTile key={f.exhibitionId} {...f} />
        ))}
      </Section>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 6 },
  logo: { backgroundColor: colors.iris700, width: 30, height: 30, borderRadius: 15, borderTopRightRadius: 4, alignItems: 'center', justifyContent: 'center' },
  logoBeard: { width: 6, height: 12, borderRadius: 3, backgroundColor: colors.beard },
  wordmark: { fontFamily: fonts.serif, fontSize: 30, fontWeight: '700', color: colors.iris900, letterSpacing: 0.5 },

  section: { marginTop: 22 },
  sectionHead: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, marginBottom: 12 },
  sectionTitle: { fontFamily: fonts.serif, fontSize: 23, fontWeight: '700', color: colors.ink },
  row: { paddingHorizontal: 16, gap: 12, paddingBottom: 8 },
  empty: { color: colors.muted, paddingVertical: 30 },
  findFriends: { width: 320, maxWidth: '100%', backgroundColor: colors.white, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line, padding: 16, gap: 12 },
  findText: { color: colors.ink, fontSize: 15, lineHeight: 21 },
  findBtn: { borderWidth: 1.5, borderColor: colors.iris700, borderRadius: radius.pill, paddingHorizontal: 16, minHeight: 40, justifyContent: 'center' },
  findBtnText: { color: colors.iris700, fontWeight: '800' },
  locationRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, paddingHorizontal: 16, marginBottom: 12 },
  locationLabel: { color: colors.muted },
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
  friendFooter: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 8, paddingVertical: 7 },
  reactionStat: { flexDirection: 'row', alignItems: 'center' },
  friendStat: { color: colors.iris800, fontSize: 12, fontWeight: '700' },
  friendTime: { marginLeft: 'auto', color: colors.muted, fontWeight: '600' },

  pickTile: { width: 256, minHeight: 290, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: colors.iris800, justifyContent: 'space-between', marginBottom: 6 },
  pickTop: { minHeight: 128, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', padding: 12 },
  label: { backgroundColor: 'rgba(255,255,255,0.92)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill },
  labelText: { color: colors.iris800, fontWeight: '800', fontSize: 11 },
  save: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(30,16,54,0.55)' },
  pickBody: { padding: 14, backgroundColor: colors.white },
  pickKicker: { color: colors.muted, fontSize: 12 },
  pickTitle: { color: colors.ink, fontFamily: fonts.serif, fontSize: 21, fontWeight: '700', marginTop: 4 },
  pickNote: { color: colors.muted, fontSize: 13, marginTop: 4 },
  pickFoot: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 10 },
  pickDates: { color: colors.ink, fontSize: 12, fontWeight: '600' },

  featTile: { width: 232, backgroundColor: colors.white, borderRadius: radius.lg, overflow: 'hidden', borderWidth: 1, borderColor: colors.line },
  featArt: { width: '100%', height: 132 },
  featBadge: { position: 'absolute', left: 10, bottom: 10 },
  featBody: { padding: 12, gap: 3 },
  reasons: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 4 },
  featTitle: { fontFamily: fonts.serif, fontSize: 17, fontWeight: '700', color: colors.ink, minHeight: 44 },
  featMeta: { color: colors.muted, fontSize: 12 },
});
