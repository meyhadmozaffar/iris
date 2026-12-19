import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Exhibition } from '../data/types';
import { formatDistance } from '../featured';
import { UserLocation } from '../hooks/useUserLocation';
import { buildRegions } from '../mapRegions';
import { artworkById, CLOSING_SOON_DAYS, distanceKm, exhibitionDates, isOnViewDuring, sameDay, startOfDay, useStore, venueById } from '../store';
import { colors, fonts, radius, shadow } from '../theme';
import { ArtImage } from './ArtImage';
import { MonthCalendar } from './MonthCalendar';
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

/** Run-date bar across the displayed month, with a tick for the selected day or a band for a range. */
function RunBar({ e, month, selected, rangeEnd }: { e: Exhibition; month: Date; selected: Date; rangeEnd?: Date }) {
  const closing = closingOn(e, selected);
  const start = new Date(month.getFullYear(), month.getMonth(), 1).getTime();
  const end = new Date(month.getFullYear(), month.getMonth() + 1, 1).getTime();
  const span = end - start;
  const from = e.opens ? Math.max(startOfDay(new Date(e.opens)).getTime(), start) : start;
  const to = e.closes ? Math.min(startOfDay(new Date(e.closes)).getTime() + 86400_000, end) : end;
  const left = Math.max(0, (from - start) / span);
  const width = Math.max(0, (to - from) / span);
  const tick = (startOfDay(selected).getTime() + 43200_000 - start) / span;
  const bandFrom = Math.min(Math.max((startOfDay(selected).getTime() - start) / span, 0), 1);
  const bandTo = rangeEnd ? Math.min(Math.max((startOfDay(rangeEnd).getTime() + 86400_000 - start) / span, 0), 1) : 0;
  return (
    <View style={styles.track} accessibilityLabel={`Runs ${exhibitionDates(e)}`}>
      {width > 0 && (
        <View style={[styles.bar, { left: `${left * 100}%`, width: `${width * 100}%` }, closing && { backgroundColor: colors.gold }, !e.closes && styles.barPermanent]} />
      )}
      {rangeEnd
        ? bandTo > bandFrom && <View style={[styles.rangeBand, { left: `${bandFrom * 100}%`, width: `${(bandTo - bandFrom) * 100}%` }]} />
        : tick >= 0 && tick <= 1 && <View style={[styles.tick, { left: `${tick * 100}%` }]} />}
    </View>
  );
}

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

  const { catalog: exhibitions } = useStore();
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
    return (day: Date) => counts.get(day.toDateString()) ?? { opens: 0, closes: 0 };
  }, [exhibitions]);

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
          { key: 'map', label: '🗺  Map' },
          { key: 'calendar', label: '📅  Calendar' },
        ]}
      />

      <View style={{ marginTop: 12 }}>
        {mode === 'map' ? (
          <>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 10 }}>
              {regions.map((r, i) => (
                <Chip
                  key={r.id}
                  label={`${i === 0 && location.source === 'device' ? '📍 ' : ''}${r.label} · ${r.venueIds.reduce((total, id) => total + (byVenue.get(id)?.length ?? 0), 0)}`}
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
                  ? 'Tap a later day to choose a date range, or the same day again for just that day.'
                  : rangeEnd
                    ? 'Tap any day to choose new dates.'
                    : 'Tap a day, then a later day, to choose a date range.'}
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

      <View style={styles.listHeader}>
        <Text style={styles.listHead}>
          {list.length} {list.length === 1 ? 'show' : 'shows'} on view{' '}
          {mode === 'map' && venueId ? `at ${venueById[venueId].name}` : mode === 'map' ? `in ${region?.label ?? 'this area'}` : 'everywhere'}{' '}
          {rangeEnd ? `between ${shortDay(day)} and ${shortDay(rangeEnd)}` : sameDay(day, new Date()) ? 'today' : `on ${dayLabel(day)}`}
        </Text>
        {mode === 'map' && venueId ? (
          <Pressable onPress={() => setVenueId(undefined)} hitSlop={10} accessibilityRole="button">
            <Text style={styles.listLink}>Show all of {region?.label}</Text>
          </Pressable>
        ) : (
          <Text style={styles.listHint}>
            {mode === 'map' ? 'Tap a pin to see one venue. ' : 'Closing soonest first; permanent collections are left out. '}
            Bars show each run this month; the dark {rangeEnd ? 'band marks your dates' : 'line marks the selected day'}.
          </Text>
        )}
      </View>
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
              <RunBar e={e} month={mode === 'calendar' ? month : new Date(day.getFullYear(), day.getMonth(), 1)} selected={day} rangeEnd={rangeEnd} />
              <Text style={[styles.rowMeta, closing && styles.closing]}>
                {e.closes ? `Runs ${exhibitionDates(e)}` : e.userAdded || e.datesPending ? 'Dates not listed yet' : 'Permanent collection, always on view'}
                {rangeEnd && e.closes && startOfDay(new Date(e.closes)).getTime() <= rangeEnd.getTime()
                  ? ' · Closes during your dates'
                  : left === 0
                    ? ' · Last day'
                    : left === 1
                      ? ' · 1 day left'
                      : left !== undefined
                        ? ` · ${left} days left`
                        : ''}
              </Text>
            </View>
          </Pressable>
        );
      })}
      {list.length === 0 && <Text style={styles.empty}>Nothing on view here for those dates. Try other dates or another city.</Text>}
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
  track: { height: 6, borderRadius: 3, backgroundColor: colors.iris100, marginTop: 6, overflow: 'hidden' },
  bar: { position: 'absolute', top: 0, bottom: 0, backgroundColor: colors.iris400, borderRadius: 3 },
  barPermanent: { backgroundColor: colors.iris200 },
  rangeBand: { position: 'absolute', top: 0, bottom: 0, backgroundColor: 'rgba(30, 16, 54, 0.45)' },
  tick: { position: 'absolute', top: -1, bottom: -1, width: 2, marginLeft: -1, backgroundColor: colors.iris900 },
  empty: { color: colors.muted, textAlign: 'center', padding: 16 },
});
