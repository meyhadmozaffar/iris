import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { AccessibilityInfo, Animated, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { Post } from '../data/types';
import { haptics } from '../feedback';
import { artHabit, Behind, behindCard, Fact, funFacts, lately, topsOf, Visit } from '../lately';
import { artworkById, exhibitionById, postVenueName, postWork, userById, venueById } from '../store';
import { colors, fonts, radius } from '../theme';
import { ArtImage } from './ArtImage';
import { cityStampFor } from './CityStamp';
import { Sheet } from './Sheet';

const HALF_DAY = 432e5;
const EVERY = 6000;

/** A person's own visits, ready to be counted. */
export const visitsOf = (posts: Post[]): Visit[] =>
  posts.map((p) => {
    const city = venueById[exhibitionById[p.exhibitionId].venueId].city;
    return {
      id: p.id,
      // A visit day is stored as its midnight; noon stays on the same day for people in other time zones.
      at: p.visitedAt ? new Date(p.visitedAt).getTime() + HALF_DAY : new Date(p.createdAt).getTime(),
      venue: postVenueName(p),
      city: cityStampFor(city)?.city ?? city,
      works: p.photos?.length ? p.photos.map((x) => ({ title: x.artworkTitle, artist: x.artistName })) : artworkById[p.artworkId]?.standIn && !p.artistName ? [] : [postWork(p)],
      withIds: p.withUserIds ?? [],
    };
  });

const count = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;

/** What someone has been into for the last three months. Hidden when they haven't logged anything in that time. */
export function Lately({ posts, visits, isMe }: { posts: Post[]; visits: Visit[]; isMe: boolean }) {
  const [now] = useState(() => Date.now());
  const [open, setOpen] = useState<Opened>();
  const { recent, tops, habit } = useMemo(() => {
    const recent = lately(visits, now);
    return { recent, tops: topsOf(recent), habit: artHabit(recent) };
  }, [visits, now]);
  const facts = useMemo(() => funFacts(visits, now, (id) => userById[id]?.name.split(' ')[0], isMe ? 'your' : 'their'), [visits, now, isMe]);
  const cells = [
    tops.artist && { kind: 'artist' as const, icon: 'person-outline' as const, label: 'Artist', name: tops.artist.name, detail: count(tops.artist.count, 'work') },
    tops.place && { kind: 'place' as const, icon: 'business-outline' as const, label: 'Museum', name: tops.place.name, detail: count(tops.place.count, 'visit') },
    habit?.kind === 'art' && { kind: 'genre' as const, icon: 'color-palette-outline' as const, label: 'Kind of art', name: habit.name, detail: count(habit.count, 'work') },
    habit?.kind === 'day' && { kind: 'day' as const, icon: 'calendar-outline' as const, label: 'Favorite art day', name: habit.name, detail: `${habit.count} ${habit.name}s` },
  ].filter((c) => !!c);
  if (!cells.length) return null;
  return (
    <View style={styles.section}>
      <View style={styles.head}>
        <Text style={styles.heading}>Lately</Text>
        <Text style={styles.when}>last 3 months</Text>
      </View>
      <View style={styles.card}>
        <View style={styles.cells}>
          {cells.map((c, i) => (
            <Pressable
              key={c.label}
              style={[styles.cell, i > 0 && styles.divided]}
              onPress={() => setOpen({ title: c.name, detail: c.detail, behind: behindCard(recent, c.kind, c.name) })}
              accessibilityRole="button"
              accessibilityLabel={`Top ${c.label.toLowerCase()} lately: ${c.name}, ${c.detail}`}
              accessibilityHint="Shows what this is based on"
            >
              <View style={styles.cellHead}>
                <Ionicons name={c.icon} size={13} color={colors.iris700} />
                <Text style={[styles.small, { flexShrink: 1 }]}>{c.label}</Text>
              </View>
              <Text style={styles.name} numberOfLines={3}>{c.name}</Text>
              <Text style={styles.small}>{c.detail}</Text>
            </Pressable>
          ))}
        </View>
        {facts.length > 0 && <FactLine facts={facts} paused={!!open} onOpen={(f) => setOpen({ title: f.text, detail: f.detail, behind: f.behind })} />}
      </View>
      {open && <BehindSheet {...open} posts={posts} onClose={() => setOpen(undefined)} />}
    </View>
  );
}

interface Opened {
  title: string;
  detail: string;
  behind: Behind[];
}

/** The works or visits behind a card or a fact. Each one opens its post. */
function BehindSheet({ title, detail, behind, posts, onClose }: Opened & { posts: Post[]; onClose: () => void }) {
  const router = useRouter();
  return (
    <Sheet title={title} onClose={onClose}>
      <Text style={styles.sheetDetail}>{`${detail} in the last 3 months`}</Text>
      {behind.map(({ visitId, work }) => {
        const post = posts.find((p) => p.id === visitId);
        // Deleted while the list was open.
        if (!post) return null;
        const photo = post.photos?.[work ?? 0];
        const { title: name, artist } = photo ? { title: photo.artworkTitle || 'Untitled', artist: photo.artistName || 'Unknown artist' } : postWork(post);
        const show = post.showTitle || exhibitionById[post.exhibitionId].title;
        const venue = postVenueName(post);
        const [heading, under] = work === undefined ? [show, venue] : [name, artist];
        const day = new Date(post.visitedAt ? new Date(post.visitedAt).getTime() + HALF_DAY : post.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        const friends = (post.withUserIds ?? []).map((id) => userById[id]?.name.split(' ')[0]).filter(Boolean);
        const meta = [day, friends.length > 0 && `with ${friends[0]}${friends.length > 1 ? ` +${friends.length - 1}` : ''}`].filter(Boolean).join(' · ');
        return (
          <Pressable
            key={`${visitId}-${work}`}
            style={styles.row}
            onPress={() => {
              onClose();
              router.push(work ? `/post/${visitId}?photo=${work + 1}` : `/post/${visitId}`);
            }}
            accessibilityRole="button"
            accessibilityLabel={`${heading}, ${under}, ${meta}`}
            accessibilityHint="Opens the post"
          >
            <ArtImage artwork={artworkById[post.artworkId]} photo={photo?.photo} style={styles.thumb} />
            <View style={{ flex: 1 }}>
              <Text style={styles.rowTitle} numberOfLines={2}>{heading}</Text>
              <Text style={styles.rowMeta} numberOfLines={1}>{under}</Text>
              <Text style={styles.rowMeta}>{meta}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.iris400} />
          </Pressable>
        );
      })}
    </Sheet>
  );
}

/** One fun fact at a time. It moves on by itself unless the device asks for less motion. Tapping it shows what's behind it; tapping the dots shows the next. */
function FactLine({ facts, paused, onOpen }: { facts: Fact[]; paused: boolean; onOpen: (fact: Fact) => void }) {
  const [turn, setTurn] = useState(0);
  const [still, setStill] = useState(true);
  const [opacity] = useState(() => new Animated.Value(1));
  const many = facts.length > 1;

  useEffect(() => {
    let open = true;
    AccessibilityInfo.isReduceMotionEnabled().then((on) => open && setStill(on)).catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setStill);
    return () => {
      open = false;
      sub?.remove();
    };
  }, []);

  // Restarts after a tap, so a fact someone just asked for gets its full time.
  useEffect(() => {
    if (still || !many || paused) return;
    const native = Platform.OS !== 'web';
    const timer = setTimeout(() => {
      Animated.timing(opacity, { toValue: 0, duration: 250, useNativeDriver: native }).start(({ finished }) => {
        if (!finished) return;
        setTurn((t) => t + 1);
        Animated.timing(opacity, { toValue: 1, duration: 250, useNativeDriver: native }).start();
      });
    }, EVERY);
    return () => clearTimeout(timer);
  }, [turn, still, many, paused, opacity]);

  const at = turn % facts.length;
  const fact = facts[at];
  const next = () => {
    haptics.tap();
    opacity.stopAnimation();
    opacity.setValue(1);
    setTurn((t) => t + 1);
  };
  return (
    <View style={styles.fact}>
      <Pressable
        onPress={() => {
          opacity.stopAnimation();
          opacity.setValue(1);
          onOpen(fact);
        }}
        style={{ flex: 1 }}
        accessibilityRole="button"
        accessibilityLabel={`${fact.text}, ${fact.detail}`}
        accessibilityHint="Shows what this is based on"
      >
        <Animated.View style={[styles.factRow, { opacity }]}>
          <Ionicons name={fact.icon} size={18} color={colors.iris700} />
          <View style={{ flexShrink: 1 }}>
            <Text style={styles.factText}>{fact.text}</Text>
            <Text style={styles.factDetail}>{fact.detail}</Text>
          </View>
          <Ionicons name="chevron-forward" size={15} color={colors.iris500} />
        </Animated.View>
      </Pressable>
      {many && (
        <Pressable onPress={next} style={styles.dots} accessibilityRole="button" accessibilityLabel="Next fun fact">
          {facts.map((f, i) => (
            <View key={f.icon} style={[styles.dot, i === at && styles.dotOn]} />
          ))}
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { paddingHorizontal: 16, marginTop: 22 },
  head: { flexDirection: 'row', alignItems: 'baseline', gap: 8, marginBottom: 10 },
  heading: { fontFamily: fonts.serif, fontSize: 20, color: colors.ink, fontWeight: '700' },
  when: { color: colors.muted, fontSize: 12 },
  card: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, borderRadius: radius.md, overflow: 'hidden' },
  cells: { flexDirection: 'row', paddingVertical: 12 },
  cell: { flex: 1, minWidth: 0, paddingHorizontal: 9, gap: 2 },
  divided: { borderLeftWidth: 1, borderLeftColor: colors.line },
  cellHead: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  name: { color: colors.ink, fontSize: 13, lineHeight: 17, fontWeight: '700' },
  small: { color: colors.muted, fontSize: 12 },
  fact: { flexDirection: 'row', alignItems: 'stretch', minHeight: 56, backgroundColor: colors.iris100 },
  factRow: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 12, paddingVertical: 8 },
  factText: { color: colors.ink, fontSize: 14, lineHeight: 19, fontWeight: '700' },
  factDetail: { color: colors.iris800, fontSize: 12, marginTop: 1 },
  dots: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 4, minWidth: 48, paddingHorizontal: 12 },
  dot: { width: 5, height: 5, borderRadius: 3, backgroundColor: colors.iris300 },
  sheetDetail: { color: colors.muted, fontSize: 14, marginBottom: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.line },
  thumb: { width: 72, height: 72, borderRadius: 4, overflow: 'hidden' },
  rowTitle: { color: colors.ink, fontSize: 15, lineHeight: 20, fontWeight: '700' },
  rowMeta: { color: colors.muted, fontSize: 13, lineHeight: 18 },
  dotOn: { backgroundColor: colors.iris700 },
});
