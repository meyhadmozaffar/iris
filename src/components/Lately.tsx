import { Ionicons } from '@expo/vector-icons';
import { useEffect, useMemo, useState } from 'react';
import { AccessibilityInfo, Animated, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { Post } from '../data/types';
import { haptics } from '../feedback';
import { artHabit, Fact, funFacts, lately, topsOf, Visit } from '../lately';
import { artworkById, exhibitionById, postVenueName, postWork, userById, venueById } from '../store';
import { colors, fonts, radius } from '../theme';
import { cityStampFor } from './CityStamp';

const HALF_DAY = 432e5;
const EVERY = 6000;

/** A person's own visits, ready to be counted. */
export const visitsOf = (posts: Post[]): Visit[] =>
  posts.map((p) => {
    const city = venueById[exhibitionById[p.exhibitionId].venueId].city;
    return {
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
export function Lately({ visits, isMe }: { visits: Visit[]; isMe: boolean }) {
  const [now] = useState(() => Date.now());
  const { tops, habit } = useMemo(() => {
    const recent = lately(visits, now);
    return { tops: topsOf(recent), habit: artHabit(recent) };
  }, [visits, now]);
  const facts = useMemo(() => funFacts(visits, now, (id) => userById[id]?.name.split(' ')[0], isMe ? 'your' : 'their'), [visits, now, isMe]);
  const cells = [
    tops.artist && { icon: 'person-outline' as const, label: 'Artist', name: tops.artist.name, detail: count(tops.artist.count, 'work') },
    tops.place && { icon: 'business-outline' as const, label: 'Museum', name: tops.place.name, detail: count(tops.place.count, 'visit') },
    habit?.kind === 'art' && { icon: 'color-palette-outline' as const, label: 'Kind of art', name: habit.name, detail: count(habit.count, 'work') },
    habit?.kind === 'day' && { icon: 'calendar-outline' as const, label: 'Favorite art day', name: habit.name, detail: `${habit.count} ${habit.name}s` },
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
            <View key={c.label} style={[styles.cell, i > 0 && styles.divided]} accessible accessibilityLabel={`Top ${c.label.toLowerCase()} lately: ${c.name}, ${c.detail}`}>
              <View style={styles.cellHead}>
                <Ionicons name={c.icon} size={13} color={colors.iris700} />
                <Text style={[styles.small, { flexShrink: 1 }]}>{c.label}</Text>
              </View>
              <Text style={styles.name} numberOfLines={3}>{c.name}</Text>
              <Text style={styles.small}>{c.detail}</Text>
            </View>
          ))}
        </View>
        {facts.length > 0 && <FactLine facts={facts} />}
      </View>
    </View>
  );
}

/** One fun fact at a time. It moves on by itself unless the device asks for less motion; tapping shows the next. */
function FactLine({ facts }: { facts: Fact[] }) {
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
    if (still || !many) return;
    const native = Platform.OS !== 'web';
    const timer = setTimeout(() => {
      Animated.timing(opacity, { toValue: 0, duration: 250, useNativeDriver: native }).start(({ finished }) => {
        if (!finished) return;
        setTurn((t) => t + 1);
        Animated.timing(opacity, { toValue: 1, duration: 250, useNativeDriver: native }).start();
      });
    }, EVERY);
    return () => clearTimeout(timer);
  }, [turn, still, many, opacity]);

  const at = turn % facts.length;
  const fact = facts[at];
  const next = () => {
    haptics.tap();
    opacity.stopAnimation();
    opacity.setValue(1);
    setTurn((t) => t + 1);
  };
  return (
    <Pressable onPress={next} disabled={!many} style={styles.fact} accessibilityRole={many ? 'button' : undefined} accessibilityLabel={`${fact.text}, ${fact.detail}`} accessibilityHint={many ? 'Shows another fun fact' : undefined}>
      <Animated.View style={[styles.factRow, { opacity }]}>
        <Ionicons name={fact.icon} size={18} color={colors.iris700} />
        <View style={{ flex: 1 }}>
          <Text style={styles.factText}>{fact.text}</Text>
          <Text style={styles.factDetail}>{fact.detail}</Text>
        </View>
      </Animated.View>
      {many && (
        <View style={styles.dots}>
          {facts.map((f, i) => (
            <View key={f.icon} style={[styles.dot, i === at && styles.dotOn]} />
          ))}
        </View>
      )}
    </Pressable>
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
  fact: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 56, paddingHorizontal: 12, paddingVertical: 8, backgroundColor: colors.iris100 },
  factRow: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  factText: { color: colors.ink, fontSize: 14, lineHeight: 19, fontWeight: '700' },
  factDetail: { color: colors.iris800, fontSize: 12, marginTop: 1 },
  dots: { flexDirection: 'row', gap: 4 },
  dot: { width: 5, height: 5, borderRadius: 3, backgroundColor: colors.iris300 },
  dotOn: { backgroundColor: colors.iris700 },
});
