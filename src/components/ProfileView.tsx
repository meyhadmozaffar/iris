import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Post } from '../data/types';
import { useToggleFollow } from '../hooks/useActions';
import { artworkById, exhibitionById, exhibitionDates, userOf, usePostScope, useStore, venueById } from '../store';
import { cityStampFor } from './CityStamp';
import { colors, fonts, radius } from '../theme';
import { ShowImage } from './ArtImage';
import { GalleryGrid, GalleryWall } from './GalleryWall';
import { ProfileBanner } from './ProfileBanner';
import { SaveAccountCard } from './SaveAccountCard';
import { useToast } from './Toast';
import { Avatar, Segmented } from './ui';

type View_ = 'wall' | 'grid' | 'want';

function badgesFor(seen: Post[]) {
  const venues = new Set(seen.map((p) => exhibitionById[p.exhibitionId].venueId));
  const cities = new Set([...venues].map((v) => venueById[v].city));
  const artists = seen.map((p) => artworkById[p.artworkId].artist);
  const badges: { icon: keyof typeof Ionicons.glyphMap; label: string; earned: boolean; hint: string }[] = [
    { icon: 'ticket-outline', label: 'First log', earned: seen.length > 0, hint: 'Log your first visit' },
    { icon: 'business-outline', label: 'Museum regular', earned: venues.size >= 3, hint: `${venues.size}/3 venues` },
    { icon: 'airplane-outline', label: 'Globetrotter', earned: cities.size >= 4, hint: `${cities.size}/4 cities` },
    { icon: 'flower-outline', label: 'Van Gogh devotee', earned: artists.filter((a) => a === 'Vincent van Gogh').length >= 2, hint: 'See 2 Van Goghs' },
    { icon: 'water-outline', label: 'Wave rider', earned: artists.includes('Katsushika Hokusai'), hint: 'See a Hokusai' },
    { icon: 'shapes-outline', label: 'Vitruvian', earned: artists.includes('Leonardo da Vinci'), hint: 'See a da Vinci' },
  ];
  // Landmark stamps for the cities they've seen art in, A to Z.
  const stamps = [...new Map(seen.map((p) => cityStampFor(venueById[exhibitionById[p.exhibitionId].venueId].city)).filter((c) => !!c).map((c) => [c!.id, c!])).values()].sort((a, b) => a.city.localeCompare(b.city));
  return { badges, venues: venues.size, cities: cities.size, stamps };
}

export function ProfileView({ userId, onBack }: { userId: string; onBack?: () => void }) {
  const { posts, me, following, wantToSee, setWallLayout, followerCount, followingCount: countFollowing } = useStore();
  usePostScope('member', userId);
  const toast = useToast();
  const toggleFollow = useToggleFollow();
  const [view, setView] = useState<View_>('wall');
  const user = userOf(userId);
  const isMe = userId === me;

  const { seen, wantIds, badges, venues, cities, stamps } = useMemo(() => {
    const own = posts.filter((p) => p.userId === userId);
    // Visits someone else logged and tagged this person in also hang on their wall,
    // unless they logged that show themselves.
    const ownShows = new Set(own.filter((p) => p.status === 'seen').map((p) => p.exhibitionId));
    const tagged = posts.filter((p) => p.userId !== userId && p.status === 'seen' && p.withUserIds?.includes(userId) && !ownShows.has(p.exhibitionId));
    const mine = [...own, ...tagged];
    const seen = mine.filter((p) => p.status === 'seen');
    const wantIds = isMe ? [...wantToSee] : [...new Set([...(user.want ?? []), ...mine.filter((p) => p.status === 'want').map((p) => p.exhibitionId)])];
    return { seen, wantIds, ...badgesFor(seen) };
  }, [posts, userId, isMe, wantToSee, user.want]);
  const followingCount = countFollowing(userId);
  const followers = followerCount(userId);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.iris50 }} contentContainerStyle={{ paddingBottom: 40 }}>
      <ProfileBanner user={user} isMe={isMe} onBack={onBack} />
      {/* Overlaps the banner's bottom edge; box-none lets taps reach the banner's buttons. */}
      <View style={styles.identity} pointerEvents="box-none">
        <View style={styles.avatarRing}>
          <Avatar user={user} size={96} />
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 10 }}>
          <Text style={styles.name}>{user.name}</Text>
        </View>
        <Text style={styles.handle}>@{user.handle}</Text>
        {!!user.bio && <Text style={styles.bio}>{user.bio}</Text>}
        {isMe && (
          <View style={styles.ownActions}>
            <Pressable onPress={() => router.push('/edit-profile')} style={styles.editProfile} accessibilityRole="button">
              <Text style={styles.editProfileText}>Edit profile</Text>
            </Pressable>
            <Pressable onPress={() => router.push('/friends')} style={styles.editProfile} accessibilityRole="button" accessibilityLabel="Find friends">
              <Text style={styles.editProfileText}><Ionicons name="person-add-outline" size={14} /> Find friends</Text>
            </Pressable>
          </View>
        )}
        {!isMe && (
          <Pressable onPress={() => toggleFollow(userId)} style={[styles.follow, following.has(userId) && styles.following]} accessibilityRole="button">
            <Text style={[styles.followText, following.has(userId) && { color: colors.iris700 }]}>{following.has(userId) ? 'Following' : 'Follow'}</Text>
          </Pressable>
        )}
      </View>

      {isMe && <SaveAccountCard />}

      <View style={{ paddingHorizontal: 16, marginTop: 18 }}>
        <Text style={[styles.section, { marginLeft: 0 }]}>{isMe ? 'Your gallery wall' : `${user.name.split(' ')[0]}’s gallery wall`}</Text>
        <Segmented<View_>
          value={view}
          onChange={setView}
          options={[
            { key: 'wall', icon: 'image-outline', label: 'Wall' },
            { key: 'grid', icon: 'grid-outline', label: 'Grid' },
            { key: 'want', icon: 'bookmark-outline', label: `Want (${wantIds.length})` },
          ]}
        />
        <View style={{ marginTop: 14 }}>
          {view === 'wall' &&
            (seen.length ? (
              <GalleryWall
                posts={seen}
                ownerId={userId}
                layout={user.wallLayout ?? undefined}
                onLayoutChange={
                  isMe
                    ? (l) => {
                        const before = user.wallLayout ?? undefined;
                        setWallLayout(l);
                        toast({ message: l ? 'Wall arranged' : 'Wall reset to automatic layout', icon: 'images', actionLabel: 'Undo', onAction: () => setWallLayout(before) });
                      }
                    : undefined
                }
              />
            ) : (
              <Empty text={isMe ? "Log your first visit" : "Nothing on the wall yet."} />
            ))}
          {view === 'grid' && (seen.length ? <GalleryGrid posts={seen} /> : <Empty text="Nothing logged yet." />)}
          {view === 'want' &&
            (wantIds.length ? (
              wantIds.map((id) => {
                const ex = exhibitionById[id];
                if (!ex) return null;
                const venue = venueById[ex.venueId];
                return (
                  <Pressable key={id} style={styles.wantRow} onPress={() => router.push(`/exhibition/${id}`)}>
                    <ShowImage exhibition={ex} style={styles.wantThumb} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.wantTitle}>{ex.title}</Text>
                      <Text style={styles.wantMeta}>
                        {venue.name} · {venue.city}
                      </Text>
                      <Text style={styles.wantMeta}>{exhibitionDates(ex)}</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={18} color={colors.iris400} />
                  </Pressable>
                );
              })
            ) : (
              <Empty text="No shows saved yet." />
            ))}
        </View>
      </View>

      <Text style={styles.section}>Badges</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 10 }}>
        {badges.map((b) => (
          <View key={b.label} style={[styles.badge, !b.earned && { opacity: 0.45 }]}>
            <Ionicons name={b.icon} size={26} color={colors.iris700} />
            <Text style={styles.badgeLabel}>{b.label}</Text>
            <Text style={styles.badgeHint}>{b.earned ? 'Earned' : b.hint}</Text>
          </View>
        ))}
      </ScrollView>

      {stamps.length > 0 && (
        <>
          <Text style={styles.section}>Passport</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}>
            {stamps.map((c) => (
              <View key={c.id} style={styles.stamp} accessibilityLabel={`${c.city}: ${c.landmark}`}>
                <Image source={c.image} style={{ width: 56, height: 56 }} />
                <Text style={styles.stampLabel}>{c.city}</Text>
              </View>
            ))}
          </ScrollView>
        </>
      )}

      {/* Plain text under the badges: what they've seen, then their people. */}
      <View style={styles.statsBlock}>
        {[
          [
            [seen.length, seen.length === 1 ? 'visit' : 'visits'],
            [venues, venues === 1 ? 'venue' : 'venues'],
            [cities, cities === 1 ? 'city' : 'cities'],
          ],
          [
            [followers.toLocaleString(), followers === 1 ? 'follower' : 'followers', 'followers'],
            [followingCount, 'following', 'following'],
          ],
        ].map((line, li) => (
          <Text key={li} style={styles.statsLine}>
            {line.map(([n, label, tab], i) => (
              <Text key={String(label)}>
                {i > 0 && <Text style={styles.statSep}>{'  ·  '}</Text>}
                {/* Followers and following open the list of people, like Instagram. */}
                <Text
                  onPress={tab ? () => router.push({ pathname: '/connections/[id]', params: { id: userId, tab: String(tab) } }) : undefined}
                  accessibilityRole={tab ? 'link' : undefined}
                  style={tab ? styles.statLink : undefined}
                >
                  <Text style={styles.statN}>{n}</Text>
                  {`\u00a0${label}`}
                </Text>
              </Text>
            ))}
          </Text>
        ))}
      </View>
    </ScrollView>
  );
}

function Empty({ text }: { text: string }) {
  return <Text style={{ color: colors.muted, textAlign: 'center', padding: 30 }}>{text}</Text>;
}

const styles = StyleSheet.create({
  identity: { alignItems: 'center', paddingHorizontal: 24, marginTop: -48 },
  avatarRing: { borderRadius: 54, padding: 4, backgroundColor: colors.iris50 },
  name: { fontFamily: fonts.serif, fontSize: 26, color: colors.ink, fontWeight: '700' },
  handle: { color: colors.muted, marginTop: 2 },
  bio: { color: colors.ink, textAlign: 'center', marginTop: 8, lineHeight: 20 },
  ownActions: { flexDirection: 'row', gap: 10, marginTop: 14 },
  editProfile: { borderWidth: 1.5, borderColor: colors.iris700, paddingHorizontal: 18, paddingVertical: 8, borderRadius: radius.pill, minHeight: 40, justifyContent: 'center' },
  editProfileText: { fontWeight: '800', color: colors.iris700 },
  follow: { marginTop: 14, backgroundColor: colors.beard, paddingHorizontal: 28, paddingVertical: 9, borderRadius: radius.pill },
  following: { backgroundColor: 'transparent', borderWidth: 1.5, borderColor: colors.iris700 },
  followText: { fontWeight: '800', color: colors.iris950 },
  section: { fontFamily: fonts.serif, fontSize: 20, color: colors.ink, fontWeight: '700', marginLeft: 16, marginTop: 22, marginBottom: 10 },
  stamp: { alignItems: 'center', width: 64 },
  stampLabel: { fontSize: 11, fontWeight: '600', color: colors.ink, marginTop: 4, textAlign: 'center' },
  badge: { width: 104, backgroundColor: colors.white, borderRadius: radius.md, padding: 10, alignItems: 'center', borderWidth: 1, borderColor: colors.line },
  badgeLabel: { fontWeight: '700', fontSize: 12, color: colors.ink, marginTop: 4, textAlign: 'center' },
  badgeHint: { fontSize: 11, color: colors.muted, marginTop: 2 },
  statsBlock: { marginTop: 20, paddingHorizontal: 16, gap: 2 },
  statsLine: { color: colors.muted, fontSize: 14, lineHeight: 22, textAlign: 'center' },
  statLink: { textDecorationLine: 'underline', textDecorationColor: colors.iris300 },
  statN: { color: colors.ink, fontWeight: '800' },
  statSep: { color: colors.iris300 },
  wantRow: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.white, padding: 10, borderRadius: radius.md, marginBottom: 10, borderWidth: 1, borderColor: colors.line },
  wantThumb: { width: 56, height: 56, borderRadius: 10 },
  wantTitle: { fontWeight: '700', color: colors.ink, fontSize: 15 },
  wantMeta: { color: colors.muted, fontSize: 12, marginTop: 2 },
});
