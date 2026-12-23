import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, Linking, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { googleCalendarUrl, planIcs, timeLabel } from '../calendar';
import { addPlanToDevice, deviceCalendar, removePlanFromDevice, useSyncedPlanIds } from '../calendarDevice';
import { haptics } from '../feedback';
import { dayKey, Plan, planDayLabel, planWhen, usePlans } from '../plans';
import { exhibitionById, userById, userOf, useStore, venueById } from '../store';
import { colors, fonts, noWebOutline, radius } from '../theme';
import { useToast } from './Toast';
import { Avatar } from './ui';

/** People you follow who saved this show to Want to see. */
export function useFriendsWhoWant(exhibitionId: string) {
  const { users, following } = useStore();
  return useMemo(() => users.filter((u) => following.has(u.id) && u.want?.includes(exhibitionId)).map((u) => u.id), [users, following, exhibitionId]);
}

function Faces({ ids, size = 28 }: { ids: string[]; size?: number }) {
  return (
    <View style={{ flexDirection: 'row' }}>
      {ids.slice(0, 5).map((id, i) => (
        <View key={id} style={[styles.face, { borderRadius: size / 2 + 2 }, i > 0 && { marginLeft: -size / 3 }]}>
          <Avatar user={userOf(id)} size={size} />
        </View>
      ))}
    </View>
  );
}

const firstNames = (ids: string[], me: string) => {
  // You first, then everyone else.
  const names = [...ids.filter((id) => id === me), ...ids.filter((id) => id !== me)].map((id) => (id === me ? 'You' : userOf(id).name.split(' ')[0]));
  if (names.length <= 2) return names.join(' and ');
  return `${names.slice(0, 2).join(', ')} and ${names.length - 2} more`;
};

/** "Maya and Ben want to see this too", tappable to their profiles. */
export function FriendsWhoWant({ exhibitionId }: { exhibitionId: string }) {
  const { me } = useStore();
  const ids = useFriendsWhoWant(exhibitionId);
  if (!ids.length) return null;
  return (
    <Pressable style={styles.wantRow} onPress={() => router.push(`/user/${ids[0]}`)} accessibilityRole="button" accessibilityLabel={`${firstNames(ids, me)} ${ids.length === 1 ? 'wants' : 'want'} to see this`}>
      <Faces ids={ids} />
      <Text style={styles.wantText}>
        <Text style={{ fontWeight: '800', color: colors.ink }}>{firstNames(ids, me)}</Text> {ids.length === 1 ? 'wants' : 'want'} to see this too
      </Text>
    </Pressable>
  );
}

/** Saves an .ics file in the browser (Apple Calendar, Outlook and most others open it). */
function downloadIcs(plan: Plan, me: string) {
  const blob = new Blob([planIcs(plan, me)], { type: 'text/calendar;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'iris-plan.ics';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/**
 * "Add to calendar" for anyone going. On a phone it goes straight into the phone's calendar
 * and then stays in sync; on the web it offers Google Calendar or an .ics file.
 */
export function PlanCalendarButton({ plan }: { plan: Plan }) {
  const { me } = useStore();
  const toast = useToast();
  const synced = useSyncedPlanIds();
  const [menu, setMenu] = useState(false);
  const [busy, setBusy] = useState(false);
  const inCalendar = synced.has(plan.id);

  const add = async () => {
    if (!deviceCalendar) return setMenu(!menu);
    if (inCalendar) return toast({ message: 'In your calendar. It updates if the plan changes.', icon: 'calendar' });
    setBusy(true);
    const result = await addPlanToDevice(plan, me);
    setBusy(false);
    if (result === 'added') {
      haptics.success();
      toast({ message: `Added to your calendar: ${planWhen(plan)}`, icon: 'calendar' });
    } else {
      toast({
        message: result === 'denied' ? 'Allow calendar access for Iris in Settings to add plans.' : 'Couldn’t add to your calendar. Try again.',
        icon: 'alert-circle-outline',
      });
    }
  };

  return (
    <View>
      <Pressable onPress={add} disabled={busy} style={styles.calBtn} accessibilityRole="button" accessibilityLabel={inCalendar ? 'In your calendar' : 'Add to calendar'}>
        <Ionicons name={inCalendar ? 'checkmark-circle' : 'calendar-outline'} size={15} color={colors.iris700} />
        <Text style={styles.calText}>{inCalendar ? 'In your calendar' : 'Add to calendar'}</Text>
      </Pressable>
      {menu && (
        <View style={styles.calMenu}>
          <Pressable
            onPress={() => {
              setMenu(false);
              void Linking.openURL(googleCalendarUrl(plan, me));
            }}
            style={styles.calOption}
            accessibilityRole="link"
          >
            <Ionicons name="logo-google" size={15} color={colors.iris700} />
            <Text style={styles.calText}>Google Calendar</Text>
          </Pressable>
          <Pressable
            onPress={() => {
              setMenu(false);
              if (Platform.OS === 'web') downloadIcs(plan, me);
              toast({ message: 'Calendar file saved. Open it to add the plan.', icon: 'download-outline' });
            }}
            style={styles.calOption}
            accessibilityRole="button"
          >
            <Ionicons name="download-outline" size={15} color={colors.iris700} />
            <Text style={styles.calText}>Apple Calendar or Outlook (.ics)</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

/** One plan: day and time, host and note, who's going, and Join / Leave / Cancel. */
export function PlanCard({ plan, showTitle }: { plan: Plan; showTitle?: boolean }) {
  const { me } = useStore();
  const [editing, setEditing] = useState(false);
  const { setGoing, cancelPlan } = usePlans();
  const toast = useToast();
  const exhibition = exhibitionById[plan.exhibitionId];
  const host = userOf(plan.hostId);
  const isHost = plan.hostId === me;
  const going = plan.going.filter((id) => userById[id]);
  const imIn = plan.going.includes(me);
  const invitedMe = plan.invited.includes(me) && !imIn;

  return (
    <Pressable style={styles.card} onPress={showTitle && exhibition ? () => router.push(`/exhibition/${exhibition.id}`) : undefined} accessibilityRole={showTitle ? 'button' : undefined}>
      <View style={styles.cardTop}>
        <View style={styles.day}>
          <Ionicons name="calendar" size={14} color={colors.white} />
          <Text style={styles.dayText}>{planWhen(plan)}</Text>
        </View>
        {invitedMe && <Text style={styles.invited}>You’re invited</Text>}
      </View>
      {showTitle && exhibition && (
        <Text style={styles.cardTitle} numberOfLines={2}>
          {exhibition.title}
          <Text style={styles.cardVenue}> · {venueById[exhibition.venueId]?.name}</Text>
        </Text>
      )}
      <Text style={styles.host}>
        {isHost ? 'Your plan' : `${host.name.split(' ')[0]}’s plan`}
        {plan.note ? `: “${plan.note}”` : ''}
      </Text>
      <View style={styles.cardBottom}>
        <Faces ids={going} size={26} />
        <Text style={styles.goingText} numberOfLines={1}>{going.length ? `${firstNames(going, me)} ${going.length === 1 && going[0] !== me ? 'is' : 'are'} going` : 'No one yet'}</Text>
        {isHost && (
          <Pressable onPress={() => setEditing(true)} style={styles.ghostBtn} accessibilityRole="button" accessibilityLabel="Edit plan">
            <Text style={styles.ghostText}>Edit</Text>
          </Pressable>
        )}
        {isHost ? (
          <Pressable
            onPress={() => {
              cancelPlan(plan);
              void removePlanFromDevice(plan.id);
              toast({ message: 'Plan cancelled', icon: 'calendar-outline' });
            }}
            style={styles.ghostBtn}
            accessibilityRole="button"
            accessibilityLabel="Cancel plan"
          >
            <Text style={styles.ghostText}>Cancel</Text>
          </Pressable>
        ) : (
          <Pressable
            onPress={() => {
              setGoing(plan, !imIn);
              if (imIn) void removePlanFromDevice(plan.id);
              haptics.tap();
              toast({ message: imIn ? 'You left the plan' : `You’re going: ${planWhen(plan)}`, icon: imIn ? 'close-circle-outline' : 'checkmark-circle' });
            }}
            style={[styles.joinBtn, imIn && styles.joinOn]}
            accessibilityRole="button"
            accessibilityLabel={imIn ? 'Leave plan' : 'Join plan'}
          >
            <Text style={[styles.joinText, imIn && { color: colors.iris700 }]}>{imIn ? 'Going ✓' : 'I’m in'}</Text>
          </Pressable>
        )}
      </View>
      {imIn && <PlanCalendarButton plan={plan} />}
      {isHost && <PlanSheet exhibitionId={plan.exhibitionId} plan={plan} visible={editing} onClose={() => setEditing(false)} />}
    </Pressable>
  );
}

/** "Any time", then every half hour from 10 AM to 8 PM (gallery hours). */
const TIMES = Array.from({ length: 21 }, (_, i) => `${String(10 + Math.floor(i / 2)).padStart(2, '0')}:${i % 2 ? '30' : '00'}`);

/** The next two weeks as tappable days. */
function nextDays(n = 14) {
  const out: string[] = [];
  const d = new Date();
  for (let i = 0; i < n; i++) {
    out.push(dayKey(d));
    d.setDate(d.getDate() + 1);
  }
  return out;
}

/**
 * Pick a day and time, add a note and invite friends. Friends who want to see the show are invited
 * by default. With `plan`, it edits that plan instead (the host only).
 */
export function PlanSheet({ exhibitionId, plan, visible, onClose }: { exhibitionId: string; plan?: Plan; visible: boolean; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const { users, following, me } = useStore();
  const { createPlan, updatePlan } = usePlans();
  const toast = useToast();
  const wanters = useFriendsWhoWant(exhibitionId);
  const days = useMemo(() => nextDays(), []);
  const [date, setDate] = useState(plan?.date ?? days[0]);
  const [time, setTime] = useState<string | undefined>(plan?.time);
  const [note, setNote] = useState(plan?.note ?? '');
  const [picked, setPicked] = useState<string[] | null>(plan ? plan.invited : null);
  const [saving, setSaving] = useState(false);
  const invited = picked ?? wanters;
  // Friends who want to see it first, then everyone else you follow.
  const friends = useMemo(() => {
    const list = users.filter((u) => u.id !== me && following.has(u.id));
    return [...list.filter((u) => wanters.includes(u.id)), ...list.filter((u) => !wanters.includes(u.id))];
  }, [users, following, me, wanters]);

  const toggle = (id: string) => setPicked(invited.includes(id) ? invited.filter((x) => x !== id) : [...invited, id]);
  const save = async () => {
    setSaving(true);
    try {
      if (plan) {
        await updatePlan(plan, { date, time, note, invited });
        haptics.success();
        toast({ message: `Plan updated: ${planWhen({ date, time })}`, icon: 'calendar' });
      } else {
        await createPlan({ exhibitionId, date, time, note, invited });
        haptics.success();
        toast({ message: `Plan made for ${planWhen({ date, time })}${invited.length ? `. ${invited.length} invited` : ''}`, icon: 'calendar' });
        setNote('');
        setTime(undefined);
        setPicked(null);
      }
      onClose();
    } catch {
      toast({ message: `Couldn’t ${plan ? 'save' : 'make'} the plan. Check your connection and try again.`, icon: 'alert-circle-outline' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <Pressable style={styles.scrim} onPress={onClose} accessibilityLabel="Close" />
      <View style={[styles.sheet, { paddingBottom: insets.bottom + 12 }]}>
        <View style={styles.head}>
          <Text style={styles.sheetTitle}>{plan ? 'Edit plan' : 'Plan a visit'}</Text>
          <Pressable onPress={onClose} hitSlop={10} accessibilityRole="button" accessibilityLabel="Close">
            <Ionicons name="close" size={24} color={colors.iris700} />
          </Pressable>
        </View>
        <ScrollView keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
          <Text style={styles.label}>When</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {days.map((d) => (
              <Pressable key={d} onPress={() => setDate(d)} style={[styles.dayChip, d === date && styles.dayChipOn]} accessibilityRole="button" accessibilityState={{ selected: d === date }}>
                <Text style={[styles.dayChipText, d === date && { color: colors.white }]}>{planDayLabel(d)}</Text>
              </Pressable>
            ))}
          </ScrollView>
          <Text style={styles.label}>Time</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {[undefined, ...TIMES].map((t) => (
              <Pressable key={t ?? 'any'} onPress={() => setTime(t)} style={[styles.dayChip, t === time && styles.dayChipOn]} accessibilityRole="button" accessibilityState={{ selected: t === time }}>
                <Text style={[styles.dayChipText, t === time && { color: colors.white }]}>{t ? timeLabel(t) : 'Any time'}</Text>
              </Pressable>
            ))}
          </ScrollView>
          <Text style={styles.label}>Note (optional)</Text>
          <TextInput defaultValue={plan?.note} onChangeText={setNote} maxLength={200} placeholder="e.g. Meet at the front steps" placeholderTextColor={colors.muted} style={[styles.input, noWebOutline]} accessibilityLabel="Plan note" />
          <Text style={styles.label}>Invite friends</Text>
          {friends.length === 0 && <Text style={styles.hint}>Follow friends to invite them. You can still make a plan for yourself.</Text>}
          {friends.map((u) => {
            const on = invited.includes(u.id);
            return (
              <Pressable key={u.id} onPress={() => toggle(u.id)} style={styles.friend} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={`Invite ${u.name}`}>
                <Avatar user={u} size={34} />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={styles.friendName} numberOfLines={1}>{u.name}</Text>
                  {wanters.includes(u.id) && <Text style={styles.friendNote}>Wants to see this</Text>}
                </View>
                <Ionicons name={on ? 'checkmark-circle' : 'ellipse-outline'} size={24} color={on ? colors.iris700 : colors.iris300} />
              </Pressable>
            );
          })}
        </ScrollView>
        <Pressable onPress={save} disabled={saving} style={[styles.save, saving && { opacity: 0.6 }]} accessibilityRole="button">
          {saving ? <ActivityIndicator color={colors.white} /> : <Text style={styles.saveText}>{plan ? 'Save changes' : `Make plan${invited.length ? ` · invite ${invited.length}` : ''}`}</Text>}
        </Pressable>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  face: { borderWidth: 2, borderColor: colors.white },
  wantRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 16, backgroundColor: colors.white, borderRadius: radius.md, padding: 10, borderWidth: 1, borderColor: colors.line },
  wantText: { flex: 1, color: colors.muted, fontSize: 14 },
  card: { backgroundColor: colors.white, borderRadius: radius.md, padding: 12, borderWidth: 1, borderColor: colors.line, marginBottom: 10 },
  cardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  day: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: colors.iris700, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 4 },
  dayText: { color: colors.white, fontWeight: '800', fontSize: 13 },
  invited: { color: colors.iris700, fontWeight: '700', fontSize: 12 },
  cardTitle: { fontWeight: '800', color: colors.ink, fontSize: 15, marginTop: 8 },
  cardVenue: { fontWeight: '400', color: colors.muted },
  host: { color: colors.ink, marginTop: 6, fontSize: 14 },
  cardBottom: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10 },
  goingText: { flex: 1, color: colors.muted, fontSize: 12 },
  joinBtn: { backgroundColor: colors.iris700, borderRadius: radius.pill, paddingHorizontal: 14, paddingVertical: 7 },
  joinOn: { backgroundColor: colors.iris100 },
  joinText: { color: colors.white, fontWeight: '800', fontSize: 13 },
  ghostBtn: { borderWidth: 1.5, borderColor: colors.line, borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 6 },
  ghostText: { color: colors.muted, fontWeight: '700', fontSize: 13 },
  calBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', marginTop: 10, paddingVertical: 4 },
  calText: { color: colors.iris700, fontWeight: '700', fontSize: 13 },
  calMenu: { marginTop: 4, borderRadius: radius.md, backgroundColor: colors.iris50, borderWidth: 1, borderColor: colors.line, overflow: 'hidden' },
  calOption: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 10 },
  scrim: { flex: 1, backgroundColor: 'rgba(20,12,40,0.35)' },
  sheet: { maxHeight: '85%', backgroundColor: colors.white, borderTopLeftRadius: 20, borderTopRightRadius: 20, paddingHorizontal: 16, paddingTop: 14 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 },
  sheetTitle: { fontFamily: fonts.serif, fontSize: 22, fontWeight: '700', color: colors.ink },
  label: { fontWeight: '800', color: colors.ink, marginTop: 16, marginBottom: 8 },
  hint: { color: colors.muted, fontSize: 13 },
  dayChip: { borderWidth: 1.5, borderColor: colors.iris300, borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 7 },
  dayChipOn: { backgroundColor: colors.iris700, borderColor: colors.iris700 },
  dayChipText: { fontWeight: '700', color: colors.iris700, fontSize: 13 },
  input: { borderWidth: 1, borderColor: colors.line, borderRadius: radius.md, padding: 12, fontSize: 15, color: colors.ink, backgroundColor: colors.iris50 },
  friend: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8 },
  friendName: { fontWeight: '700', color: colors.ink },
  friendNote: { color: colors.iris700, fontSize: 12, marginTop: 1 },
  save: { marginTop: 12, backgroundColor: colors.iris700, borderRadius: radius.pill, paddingVertical: 14, alignItems: 'center' },
  saveText: { color: colors.white, fontWeight: '800', fontSize: 16 },
});
