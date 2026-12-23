import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Exhibition } from '../data/types';
import { formatDistance } from '../featured';
import { UserLocation } from '../hooks/useUserLocation';
import { buildRegions } from '../mapRegions';
import { dayKey, rsvpOf, usePlans } from '../plans';
import { artworkById, CLOSING_SOON_DAYS, distanceKm, exhibitionDates, isOnViewDuring, sameDay, startOfDay, useStore, venueById } from '../store';
import { colors, fonts, radius, shadow } from '../theme';
import { ArtImage } from './ArtImage';
import { MonthCalendar } from './MonthCalendar';
import { PlanCard } from './Plans';
import { Chip, Segmented } from './ui';
import { VenueMap } from './VenueMap';
import { MapPin } from './VenueMap.types';

type Mode = 'map' | 'calendar';

/** Days from the selected day until the show closes (0 = last day); undefined if permanent. */
const daysLeftFrom = (e: Exhibition, day: Date) =>
  e.closes ? Math.round((startOfDay(new Date(e.closes)).getTime() - startOfDay(day).getTime()) / 86400_000) : undefined;
const closingOn = (e: Exhibition, day: Date) => {
  const d = daysLeftFrom(e, day);
  return d !== undefined && d >= 0 && d <= CLOSING_SOON_DAYS;
};

const dayLabel = (d: Date) => (sameDay(d, new Date()) ? 'today' : d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }));
const shortDay = (d: Date) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

/** Calendar + map of what's on view, sharing one selected day or date range. */
export function OnViewWidget({ location }: { location: UserLocation }) {
  const [mode, setMode] = useState<Mode>('map');
  const [day, setDay] = useState(() => startOfDay(new Date()));
  /** Set when a range is picked; `day` is then its first day. */
  const [rangeEnd, setRangeEnd] = useState<Date | undefined>();
  /** After one tap on the calendar, the next tap picks the range's end. */
  const [awaitingEnd, setAwaitingEnd] = useState(false);
  const last = rangeEnd ?? day;
  const [month, setMonth] = useState(() => new Date(day.getFullYear(), day.getMonth(), 1));
  const [regionId, setRegionId] = useState<string | undefined>();
  const [venueId, setVenueId] = useState<string | undefined>();

  const { catalog: exhibitions, me } = useStore();
  const { plans } = usePlans();
  /** Plans you're going to or invited to; these show on the calendar. */
  const myPlans = useMemo(() => plans.filter((p) => (rsvpOf(p, me) ?? (p.invited.includes(me) ? 'invited' : null)) && rsvpOf(p, me) !== 'no'), [plans, me]);
  const onView = useMemo(() => exhibitions.filter((e) => isOnViewDuring(e, day, last)), [day, last, exhibitions]);
  const byVenue = useMemo(() => {
    const groups = new Map<string, Exhibition[]>();
    for (const show of onView) {
      const group = groups.get(show.venueId) ?? [];
      group.push(show);
      groups.set(show.venueId, group);
    }
    return groups;
  }, [onView]);
  const regions = useMemo(() => buildRegions([...byVenue.keys()], location), [byVenue, location]);
  const region = regions.find((r) => r.id === regionId) ?? regions[0];

  const pins: MapPin[] = useMemo(
    () =>
      (region?.venueIds ?? []).map((vid) => {
        const v = venueById[vid];
        const shows = byVenue.get(vid) ?? [];
        return { id: vid, lat: v.lat!, lng: v.lng!, title: v.name, subtitle: shows.map((s) => s.title).join(' · '), count: shows.length, closing: shows.some((s) => closingOn(s, day)) };
      }),
    [region, byVenue, day],
  );

  const marks = useMemo(() => {
    const counts = new Map<string, { opens: number; closes: number }>();
    for (const show of exhibitions) {
      for (const field of ['opens', 'closes'] as const) {
        const date = show[field];
        if (!date) continue;
        const key = new Date(date).toDateString();
        const count = counts.get(key) ?? { opens: 0, closes: 0 };
        count[field]++;
        counts.set(key, count);
      }
    }
    const planCounts = new Map<string, number>();
    // A plan still picking a time marks each of its option days.
    for (const p of myPlans) for (const d of new Set(p.options?.map((o) => o.date) ?? [p.date])) planCounts.set(d, (planCounts.get(d) ?? 0) + 1);
    return (day: Date) => ({ ...(counts.get(day.toDateString()) ?? { opens: 0, closes: 0 }), plans: planCounts.get(dayKey(day)) ?? 0 });
  }, [exhibitions, myPlans]);
  const plansInView = myPlans.filter((p) => (p.options?.map((o) => o.date) ?? [p.date]).some((d) => d >= dayKey(day) && d <= dayKey(last)));

  // The calendar is about run dates, so it leaves out permanent collections.
  const list = (mode === 'map' ? onView.filter((e) => (venueId ? e.venueId === venueId : region?.venueIds.includes(e.venueId))) : onView.filter((e) => e.closes))
    .slice()
    .sort((a, b) => (daysLeftFrom(a, day) ?? 1e9) - (daysLeftFrom(b, day) ?? 1e9));

  /** Single tap: one day. A second tap on a later day turns it into a range. */
  const pickDay = (picked: Date) => {
    const d = startOfDay(picked);
    setVenueId(undefined);
    if (awaitingEnd && d.getTime() >= day.getTime()) {
      setRangeEnd(sameDay(d, day) ? undefined : d);
      setAwaitingEnd(false);
      return;
    }
    setDay(d);
    setRangeEnd(undefined);
    setAwaitingEnd(true);
  };

  const resetToToday = () => {
    setDay(startOfDay(new Date()));
    setRangeEnd(undefined);
    setAwaitingEnd(false);
    setVenueId(undefined);
    setMonth(new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  };

  const when = rangeEnd ? `${shortDay(day)} – ${shortDay(rangeEnd)}` : dayLabel(day);

  return (
    <View style={[styles.card, shadow]}>
      <View style={styles.head}>
        <Text style={styles.title}>On view {when}</Text>
        {(!sameDay(day, new Date()) || rangeEnd) && (
          <Pressable onPress={resetToToday} hitSlop={10}>
            <Text style={styles.reset}>Back to today</Text>
          </Pressable>
        )}
      </View>
      <Segmented<Mode>
        value={mode}
        onChange={setMode}
        options={[
          { key: 'map', icon: 'map-outline', label: 'Map' },
          { key: 'calendar', icon: 'calendar-outline', label: 'Calendar' },
        ]}
      />

      <View style={{ marginTop: 12 }}>
        {mode === 'map' ? (
          <>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 10 }}>
              {regions.map((r, i) => (
                <Chip
                  key={r.id}
                  icon={i === 0 && location.source === 'device' ? 'location-outline' : undefined}
                  label={`${r.label} · ${r.venueIds.reduce((total, id) => total + (byVenue.get(id)?.length ?? 0), 0)}`}
                  active={r.id === region?.id}
                  onPress={() => {
                    setRegionId(r.id);
                    setVenueId(undefined);
                  }}
                />
              ))}
            </ScrollView>
            {region && <VenueMap region={region} pins={pins} selectedId={venueId} onSelect={setVenueId} user={location.source === 'device' ? location : undefined} />}
          </>
        ) : (
          <>
            <MonthCalendar month={month} selected={day} rangeEnd={rangeEnd} onSelect={pickDay} onMonthChange={setMonth} marks={marks} />
            <View style={styles.rangeHint}>
              <Text style={[styles.listHint, { flex: 1 }]}>
                {awaitingEnd
                  ? 'Choose an end date or tap again for one day.'
                  : rangeEnd
                    ? 'Choose new dates.'
                    : 'Select a day or date range.'}
              </Text>
              {rangeEnd && (
                <Pressable
                  onPress={() => {
                    setRangeEnd(undefined);
                    setAwaitingEnd(false);
                  }}
                  hitSlop={10}
                  accessibilityRole="button"
                >
                  <Text style={styles.listLink}>Clear range</Text>
                </Pressable>
              )}
            </View>
          </>
        )}
      </View>

      {mode === 'calendar' && plansInView.length > 0 && (
        <View style={{ marginTop: 14 }}>
          <Text style={[styles.listHead, { marginBottom: 8 }]}>Your plans</Text>
          {plansInView.map((p) => (
            <PlanCard key={p.id} plan={p} showTitle />
          ))}
        </View>
      )}
      {mode === 'map' && venueId ? (
        <View style={styles.listHeader}>
          <Text style={styles.listHead}>{venueById[venueId].name}</Text>
          <Pressable onPress={() => setVenueId(undefined)} hitSlop={10} accessibilityRole="button">
            <Text style={styles.listLink}>Show all of {region?.label}</Text>
          </Pressable>
        </View>
      ) : null}
      {list.map((e) => {
        const venue = venueById[e.venueId];
        const left = daysLeftFrom(e, day);
        const closing = closingOn(e, day);
        return (
          <Pressable key={e.id} style={styles.row} onPress={() => router.push(`/exhibition/${e.id}`)} accessibilityRole="button">
            <ArtImage artwork={artworkById[e.artworkIds[0]]} style={styles.thumb} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={styles.rowTitle} numberOfLines={1}>
                {e.title}
              </Text>
              <Text style={styles.rowMeta} numberOfLines={1}>
                {venue.name}{venue.lat != null && venue.lng != null && ` · ${formatDistance(distanceKm(location, venue))}`}
              </Text>
              <Text style={[styles.rowMeta, closing && styles.closing]}>
                {e.closes ? exhibitionDates(e) : e.userAdded || e.datesPending ? 'Dates not listed yet' : 'Permanent collection'}
                {rangeEnd && e.closes && startOfDay(new Date(e.closes)).getTime() <= rangeEnd.getTime()
                  ? ' · Closes during your dates'
                  : left === 0
                    ? ' · Last day'
                    : left === 1
                      ? ' · 1 day left'
                      : closing && left !== undefined
                        ? ` · ${left} days left`
                        : ''}
              </Text>
            </View>
          </Pressable>
        );
      })}
      {list.length === 0 && <Text style={styles.empty}>No shows for these dates.</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.white, borderRadius: radius.lg, padding: 14, marginTop: 8 },
  head: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 10 },
  title: { fontFamily: fonts.serif, fontSize: 20, fontWeight: '700', color: colors.ink },
  reset: { color: colors.iris700, fontWeight: '700', fontSize: 13 },
  listHeader: { marginTop: 18, marginBottom: 8, gap: 3 },
  listHead: { fontFamily: fonts.serif, fontSize: 17, fontWeight: '700', color: colors.ink },
  listHint: { color: colors.muted, fontSize: 12, lineHeight: 17 },
  listLink: { color: colors.iris700, fontWeight: '700', fontSize: 13 },
  rangeHint: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginTop: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderTopWidth: 1, borderTopColor: colors.line },
  thumb: { width: 56, height: 56, borderRadius: 10 },
  rowTitle: { fontWeight: '700', color: colors.ink, fontSize: 15 },
  rowMeta: { color: colors.muted, fontSize: 12, marginTop: 2 },
  closing: { color: colors.goldInk, fontWeight: '700' },
  empty: { color: colors.muted, textAlign: 'center', padding: 16 },
});
