import { Ionicons } from '@expo/vector-icons';
import { Href, router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, SectionList, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ArtImage } from '../../components/ArtImage';
import { Avatar } from '../../components/ui';
import { reactionText } from '../../data/reactions';
import { User } from '../../data/types';
import { slotLabel } from '../../calendar';
import { planWhen, rsvpOf, undecided, usePlans } from '../../plans';
import { closingLabel } from '../../components/ClosingSoon';
import { artworkById, exhibitionById, isClosingSoon, postShowTitle, postWork, timeAgo, userOf, useStore, venueById } from '../../store';
import { colors, fonts, radius } from '../../theme';

interface Item {
  id: string;
  createdAt: string;
  user?: User;
  icon?: keyof typeof Ionicons.glyphMap;
  text: string;
  artworkId?: string;
  href: Href;
}

export default function Activity() {
  const insets = useSafeAreaInsets();
  const { posts, wantToSee, follows, me } = useStore();
  const { plans } = usePlans();

  const items = useMemo(() => {
    const list: Item[] = [];
    const mine = posts.filter((p) => p.userId === me);

    for (const f of follows.filter((f) => f.followee === me)) {
      list.push({ id: `f_${f.follower}`, createdAt: f.createdAt, user: userOf(f.follower), text: 'started following you', href: `/user/${f.follower}` });
    }

    for (const post of posts.filter((p) => p.userId !== me && p.withUserIds?.includes(me))) {
      list.push({ id: `t_${post.id}`, createdAt: post.createdAt, user: userOf(post.userId), text: `tagged you in their visit to ${postShowTitle(post)}`, artworkId: post.artworkId, href: `/post/${post.id}` });
    }

    for (const post of mine) {
      const work = postWork(post).title;
      for (const c of post.comments.filter((c) => c.userId !== me)) {
        list.push({ id: c.id, createdAt: c.createdAt, user: userOf(c.userId), text: `commented on ${work}: “${c.text}”`, artworkId: post.artworkId, href: `/post/${post.id}` });
      }
      for (const [uid, r] of Object.entries(post.reactedBy ?? {})) {
        if (uid === me) continue;
        list.push({ id: `r_${post.id}_${uid}`, createdAt: r.at, user: userOf(uid), text: r.key.startsWith('art:') ? `reacted with ${reactionText(r.key)} to ${work}` : `reacted ${reactionText(r.key)} to ${work}`, artworkId: post.artworkId, href: `/post/${post.id}` });
      }
    }

    // Plans: invitations to you, and friends joining plans you made.
    for (const plan of plans) {
      const ex = exhibitionById[plan.exhibitionId];
      if (!ex) continue;
      const when = planWhen(plan);
      const href = `/plan/${plan.id}`;
      const art = ex.artworkIds[0];
      if (plan.hostId !== me && plan.invited.includes(me) && !rsvpOf(plan, me)) {
        const text = undecided(plan) ? `invited you to see ${ex.title}. Pick the times that work (${when})` : `invited you to see ${ex.title} (${when})`;
        list.push({ id: `pi_${plan.id}`, createdAt: plan.createdAt, user: userOf(plan.hostId), text, artworkId: art, href });
      }
      if (plan.hostId === me) {
        for (const uid of plan.going.filter((u) => u !== me)) {
          list.push({ id: `pj_${plan.id}_${uid}`, createdAt: plan.createdAt, user: userOf(uid), text: `is joining your visit to ${ex.title} (${when})`, artworkId: art, href });
        }
        for (const uid of plan.maybe) {
          list.push({ id: `pm_${plan.id}_${uid}`, createdAt: plan.createdAt, user: userOf(uid), text: `might join your visit to ${ex.title}`, artworkId: art, href });
        }
        for (const uid of plan.declined) {
          list.push({ id: `pd_${plan.id}_${uid}`, createdAt: plan.createdAt, user: userOf(uid), text: `can’t make your visit to ${ex.title}`, artworkId: art, href });
        }
        for (const [uid, v] of Object.entries(plan.votes)) {
          if (uid === me || !undecided(plan)) continue;
          const picks = v.picks.map((i) => plan.options![i]).filter(Boolean).map(slotLabel).join(', ');
          list.push({ id: `pv_${plan.id}_${uid}`, createdAt: v.at, user: userOf(uid), text: `can do ${picks} for ${ex.title}`, artworkId: art, href });
        }
        for (const [uid, s] of Object.entries(plan.suggestions)) {
          if (uid === me) continue;
          list.push({ id: `ps_${plan.id}_${uid}`, createdAt: s.at, user: userOf(uid), text: `suggested ${slotLabel(s)} for ${ex.title}`, artworkId: art, href });
        }
      }
    }

    // A nudge for saved shows that are about to close.
    for (const id of wantToSee) {
      const ex = exhibitionById[id];
      if (!ex || !isClosingSoon(ex)) continue;
      list.push({ id: `w_${id}`, createdAt: new Date().toISOString(), icon: 'alarm-outline', text: `${ex.title} at ${venueById[ex.venueId].name} closes soon (${closingLabel(ex).toLowerCase()}).`, artworkId: ex.artworkIds[0], href: `/exhibition/${id}` });
    }

    return list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [posts, wantToSee, follows, me, plans]);

  const [dayAgo] = useState(() => Date.now() - 24 * 3600_000);
  const groups = [
    { title: 'Today', data: items.filter((i) => new Date(i.createdAt).getTime() >= dayAgo) },
    { title: 'Earlier', data: items.filter((i) => new Date(i.createdAt).getTime() < dayAgo) },
  ].filter((g) => g.data.length);

  return (
    <SectionList
      style={{ flex: 1, backgroundColor: colors.iris50 }}
      contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: 16, paddingBottom: 32 }}
      sections={groups}
      stickySectionHeadersEnabled={false}
      ListHeaderComponent={<Text style={styles.h1}>Activity</Text>}
      ListEmptyComponent={
        <View style={styles.empty}>
          <Ionicons name="notifications-outline" size={28} color={colors.iris400} />
          <Text style={styles.emptyText}>No activity yet.</Text>
        </View>
      }
      renderSectionHeader={({ section }) => <Text style={styles.group}>{section.title}</Text>}
      renderItem={({ item }) => (
        <Pressable key={item.id} style={styles.row} onPress={() => router.push(item.href)}>
          {item.user ? (
            <Avatar user={item.user} size={40} />
          ) : (
            <View style={styles.iconBubble}>
              <Ionicons name={item.icon ?? 'sparkles'} size={20} color={colors.iris700} />
            </View>
          )}
          <Text style={styles.text}>
            {item.user && <Text style={{ fontWeight: '700' }}>{item.user.name} </Text>}
            {item.text}
            <Text style={styles.time}> {timeAgo(item.createdAt)}</Text>
          </Text>
          {item.artworkId && artworkById[item.artworkId] && <ArtImage artwork={artworkById[item.artworkId]} style={styles.thumb} />}
        </Pressable>
      )}
    />
  );
}

const styles = StyleSheet.create({
  h1: { fontFamily: fonts.serif, fontSize: 30, fontWeight: '700', color: colors.iris900, marginBottom: 4 },
  group: { fontWeight: '800', color: colors.iris700, fontSize: 12, marginTop: 18, marginBottom: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.line },
  iconBubble: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.iris100, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1, color: colors.ink, fontSize: 14, lineHeight: 20 },
  time: { color: colors.muted, fontSize: 12 },
  empty: { alignItems: 'center', padding: 32, gap: 10 },
  emptyText: { color: colors.muted, textAlign: 'center', lineHeight: 20 },
  thumb: { width: 46, height: 46, borderRadius: radius.sm },
});
