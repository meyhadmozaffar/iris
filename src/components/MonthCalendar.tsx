import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { sameDay } from '../store';
import { colors, fonts, radius } from '../theme';

const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

export interface DayMarks {
  opens: number;
  closes: number;
  /** Your plans that day (going or invited). */
  plans?: number;
}

/** Month grid. Green dots mark openings, gold dots closings, purple dots your plans. Shows a shaded band for a date range. */
export function MonthCalendar({
  month,
  selected,
  rangeEnd,
  onSelect,
  onMonthChange,
  marks,
  showLegend = true,
}: {
  month: Date;
  selected: Date;
  /** End of a selected range; the band runs from `selected` to here. */
  rangeEnd?: Date;
  onSelect: (day: Date) => void;
  onMonthChange: (month: Date) => void;
  marks: (day: Date) => DayMarks;
  showLegend?: boolean;
}) {
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells: (Date | null)[] = [
    ...Array.from({ length: first.getDay() }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => new Date(month.getFullYear(), month.getMonth(), i + 1)),
  ];
  while (cells.length % 7) cells.push(null);
  const today = new Date();
  const shift = (n: number) => onMonthChange(new Date(month.getFullYear(), month.getMonth() + n, 1));

  return (
    <View>
      <View style={styles.header}>
        <Pressable onPress={() => shift(-1)} hitSlop={12} style={styles.nav} accessibilityLabel="Previous month">
          <Ionicons name="chevron-back" size={20} color={colors.iris700} />
        </Pressable>
        <Text style={styles.month}>{first.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</Text>
        <Pressable onPress={() => shift(1)} hitSlop={12} style={styles.nav} accessibilityLabel="Next month">
          <Ionicons name="chevron-forward" size={20} color={colors.iris700} />
        </Pressable>
      </View>
      <View style={styles.row}>
        {WEEKDAYS.map((d, i) => (
          <Text key={i} style={styles.weekday}>
            {d}
          </Text>
        ))}
      </View>
      {Array.from({ length: cells.length / 7 }, (_, w) => (
        <View key={w} style={styles.row}>
          {cells.slice(w * 7, w * 7 + 7).map((day, i) => {
            if (!day) return <View key={i} style={styles.cell} />;
            const t = day.getTime();
            const isStart = sameDay(day, selected);
            const isEnd = !!rangeEnd && sameDay(day, rangeEnd);
            const isSel = isStart || isEnd;
            const inRange = !!rangeEnd && t >= selected.getTime() && t <= rangeEnd.getTime();
            const isToday = sameDay(day, today);
            const m = marks(day);
            return (
              <Pressable
                key={i}
                style={styles.cell}
                onPress={() => onSelect(day)}
                accessibilityRole="button"
                accessibilityState={{ selected: isSel }}
                accessibilityLabel={`${day.toDateString()}${m.opens ? `, ${m.opens} opening` : ''}${m.closes ? `, ${m.closes} closing` : ''}${m.plans ? `, ${m.plans} ${m.plans === 1 ? 'plan' : 'plans'}` : ''}`}
              >
                {inRange && (
                  <View
                    style={[
                      styles.band,
                      isStart && { left: '50%' },
                      isEnd && { right: '50%' },
                      (i === 0 || day.getDate() === 1) && !isStart && styles.bandStartCap,
                      (i === 6 || day.getDate() === daysInMonth) && !isEnd && styles.bandEndCap,
                    ]}
                  />
                )}
                <View style={[styles.day, isToday && styles.today, isSel && styles.selected]}>
                  <Text style={[styles.dayText, isSel && { color: colors.white }]}>{day.getDate()}</Text>
                </View>
                <View style={styles.dots}>
                  {m.opens > 0 && <View style={[styles.dot, { backgroundColor: colors.stem }]} />}
                  {m.closes > 0 && <View style={[styles.dot, { backgroundColor: colors.gold }]} />}
                  {!!m.plans && <View style={[styles.dot, { backgroundColor: colors.iris700 }]} />}
                </View>
              </Pressable>
            );
          })}
        </View>
      ))}
      {showLegend && (
        <View style={styles.legend}>
          <View style={[styles.dot, { backgroundColor: colors.stem }]} />
          <Text style={styles.legendText}>Opens</Text>
          <View style={[styles.dot, { backgroundColor: colors.gold, marginLeft: 12 }]} />
          <Text style={styles.legendText}>Closes</Text>
          <View style={[styles.dot, { backgroundColor: colors.iris700, marginLeft: 12 }]} />
          <Text style={styles.legendText}>Your plans</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 },
  nav: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  month: { fontFamily: fonts.serif, fontSize: 18, fontWeight: '700', color: colors.ink },
  row: { flexDirection: 'row' },
  weekday: { flex: 1, textAlign: 'center', color: colors.muted, fontSize: 11, fontWeight: '700', marginBottom: 4 },
  cell: { flex: 1, alignItems: 'center', paddingVertical: 2, minHeight: 44 },
  band: { position: 'absolute', top: 2, height: 32, left: 0, right: 0, backgroundColor: colors.iris100 },
  bandStartCap: { borderTopLeftRadius: 16, borderBottomLeftRadius: 16, left: 4 },
  bandEndCap: { borderTopRightRadius: 16, borderBottomRightRadius: 16, right: 4 },
  day: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  today: { borderWidth: 1.5, borderColor: colors.iris500 },
  selected: { backgroundColor: colors.iris700, borderColor: colors.iris700 },
  dayText: { color: colors.ink, fontSize: 14, fontWeight: '600' },
  dots: { flexDirection: 'row', gap: 3, height: 6, marginTop: 2 },
  dot: { width: 5, height: 5, borderRadius: radius.pill },
  legend: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 6 },
  legendText: { color: colors.muted, fontSize: 11 },
});
