import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Exhibition } from '../data/types';
import { isOnViewDuring, sameDay, startOfDay } from '../store';
import { colors, radius } from '../theme';
import { MonthCalendar } from './MonthCalendar';
import { Chip } from './ui';

const NO_MARKS = () => ({ opens: 0, closes: 0 });
const label = (d: Date) => d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });

/** "When did you go?" Today, yesterday, or any past day; flags dates outside the show's run. */
export function VisitDateField({ value, onChange, exhibition }: { value: Date; onChange: (d: Date) => void; exhibition?: Exhibition }) {
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState(() => new Date(value.getFullYear(), value.getMonth(), 1));
  const today = startOfDay(new Date());
  const yesterday = new Date(today.getTime() - 86400_000);
  const isToday = sameDay(value, today);
  const isYesterday = sameDay(value, yesterday);
  const picked = !isToday && !isYesterday;
  const outsideRun = exhibition && !isOnViewDuring(exhibition, value, value);

  return (
    <View>
      <View style={styles.row}>
        <Chip label="Today" active={isToday} onPress={() => (onChange(today), setOpen(false))} />
        <Chip label="Yesterday" active={isYesterday} onPress={() => (onChange(yesterday), setOpen(false))} />
        <Pressable
          onPress={() => setOpen((o) => !o)}
          style={[styles.pick, picked && styles.pickOn]}
          accessibilityRole="button"
          accessibilityState={{ expanded: open }}
          accessibilityLabel={picked ? `Visited ${label(value)}. Change date` : 'Pick a date from the calendar'}
        >
          <Ionicons name="calendar-outline" size={16} color={picked ? colors.white : colors.iris700} />
          <Text style={[styles.pickText, picked && { color: colors.white }]}>{picked ? label(value) : 'Pick a date'}</Text>
          <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={14} color={picked ? colors.white : colors.iris700} />
        </Pressable>
      </View>
      {open && (
        <View style={styles.calendar}>
          <MonthCalendar
            month={month}
            selected={value}
            onMonthChange={setMonth}
            marks={NO_MARKS}
            showLegend={false}
            onSelect={(d) => {
              if (d.getTime() > today.getTime()) return; // can't have visited in the future
              onChange(startOfDay(d));
              setOpen(false);
            }}
          />
          <Text style={styles.hint}>Future dates can’t be picked. Use Want to see for those.</Text>
        </View>
      )}
      {outsideRun && (
        <View style={styles.warn}>
          <Ionicons name="alert-circle" size={16} color={colors.goldInk} />
          <Text style={styles.warnText}>This show wasn’t open on {label(value)}. Double-check the date.</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  pick: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.pill, backgroundColor: colors.iris100, borderWidth: 1, borderColor: colors.iris300 },
  pickOn: { backgroundColor: colors.iris700, borderColor: colors.iris700 },
  pickText: { color: colors.iris800, fontSize: 13, fontWeight: '700' },
  calendar: { marginTop: 10, backgroundColor: colors.white, borderRadius: radius.md, padding: 10, borderWidth: 1, borderColor: colors.line },
  hint: { color: colors.muted, fontSize: 12, marginTop: 4 },
  warn: { flexDirection: 'row', gap: 6, alignItems: 'center', marginTop: 10, padding: 10, borderRadius: radius.md, backgroundColor: colors.beardSoft },
  warnText: { flex: 1, color: colors.goldInk, fontSize: 12, fontWeight: '600' },
});
