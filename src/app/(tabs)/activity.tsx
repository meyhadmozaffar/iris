import { Ionicons } from '@expo/vector-icons';
import { Href, router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, SectionList, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ArtImage } from '../../components/ArtImage';
import { Avatar } from '../../components/ui';
import { ME } from '../../data/seed';
import { REACTIONS, User } from '../../data/types';
import { artworkById, exhibitionById, exhibitionDates, timeAgo, userById, useStore, venueById } from '../../store';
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

const hoursAgo = (h: number) => new Date(Date.now() - h * 3600_000).toISOString();

export default function Activity() {
  const insets = useSafeAreaInsets();
  const { posts, wantToSee, following } = useStore();

  const items = useMemo(() => {
    const list: Item[] = [];
    const mine = posts.filter((p) => p.userId === ME);

    for (const post of posts.filter((p) => p.userId !== ME && p.withUserIds?.includes(ME))) {
      list.push({ id: `t_${post.id}`, createdAt: post.createdAt, user: userById[post.userId], text: `tagged you in their visit to ${exhibitionById[post.exhibitionId].title}`, artworkId: post.artworkId, href: `/post/${post.id}` });
    }

    for (const post of mine) {
      const artwork = artworkById[post.artworkId];
      for (const c of post.comments.filter((c) => c.userId !== ME)) {
        list.push({ id: c.id, createdAt: c.createdAt, user: userById[c.userId], text: `commented on ${artwork.title}: “${c.text}”`, artworkId: artwork.id, href: `/post/${post.id}` });
      }
      const total = Object.values(post.reactions).reduce((a, b) => a + b, 0);
      if (total > 0) {
        const top = REACTIONS.reduce((best, r) => (post.reactions[r.key] > post.reactions[best.key] ? r : best));
        list.push({ id: `r_${post.id}`, createdAt: post.createdAt, icon: 'heart', text: `${total} ${total === 1 ? 'person' : 'people'} reacted ${top.emoji} to ${artwork.title}`, artworkId: artwork.id, href: `/post/${post.id}` });
      }
    }

    for (const id of wantToSee) {
      const ex = exhibitionById[id];
      if (!ex) continue;
      list.push({ id: `w_${id}`, createdAt: hoursAgo(2), icon: 'alarm-outline', text: `Reminder: ${ex.title} at ${venueById[ex.venueId].name} is on your Want to see list (${exhibitionDates(ex)}).`, artworkId: ex.artworkIds[0], href: `/exhibition/${id}` });
    }

    // Example follow events until there is a real notifications service.
    (
      [
        ['u_ines', 20],
        ['u_theo', 52],
      ] as const
    ).forEach(([uid, h]) => {
      if (!following.has(uid)) return;
      list.push({ id: `f_${uid}`, createdAt: hoursAgo(h), user: userById[uid], text: 'started following you', href: `/user/${uid}` });
    });

    return list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [posts, wantToSee, following]);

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
          {item.artworkId && <ArtImage artwork={artworkById[item.artworkId]} style={styles.thumb} />}
        </Pressable>
      )}
    />
  );
}

const styles = StyleSheet.create({
  h1: { fontFamily: fonts.serif, fontSize: 30, fontWeight: '700', color: colors.iris900, marginBottom: 4 },
  group: { fontWeight: '800', color: colors.iris700, fontSize: 12, letterSpacing: 0.8, textTransform: 'uppercase', marginTop: 18, marginBottom: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.line },
  iconBubble: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.iris100, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1, color: colors.ink, fontSize: 14, lineHeight: 20 },
  time: { color: colors.muted, fontSize: 12 },
  thumb: { width: 46, height: 46, borderRadius: radius.sm },
});
