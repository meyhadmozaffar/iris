import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { haptics } from '../feedback';
import { dayKey, Plan, planDayLabel, usePlans } from '../plans';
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

/** One plan: day, host and note, who's going, and Join / Leave / Cancel. */
export function PlanCard({ plan, showTitle }: { plan: Plan; showTitle?: boolean }) {
  const { me } = useStore();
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
          <Text style={styles.dayText}>{planDayLabel(plan.date)}</Text>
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
        {isHost ? (
          <Pressable
            onPress={() => {
              cancelPlan(plan);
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
              haptics.tap();
              toast({ message: imIn ? 'You left the plan' : `You’re going: ${planDayLabel(plan.date)}`, icon: imIn ? 'close-circle-outline' : 'checkmark-circle' });
            }}
            style={[styles.joinBtn, imIn && styles.joinOn]}
            accessibilityRole="button"
            accessibilityLabel={imIn ? 'Leave plan' : 'Join plan'}
          >
            <Text style={[styles.joinText, imIn && { color: colors.iris700 }]}>{imIn ? 'Going ✓' : 'I’m in'}</Text>
          </Pressable>
        )}
      </View>
    </Pressable>
  );
}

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

/** Pick a day, add a note and invite friends. Friends who want to see the show are invited by default. */
export function PlanSheet({ exhibitionId, visible, onClose }: { exhibitionId: string; visible: boolean; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const { users, following, me } = useStore();
  const { createPlan } = usePlans();
  const toast = useToast();
  const wanters = useFriendsWhoWant(exhibitionId);
  const days = useMemo(() => nextDays(), []);
  const [date, setDate] = useState(days[0]);
  const [note, setNote] = useState('');
  const [picked, setPicked] = useState<string[] | null>(null);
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
      await createPlan({ exhibitionId, date, note, invited });
      haptics.success();
      toast({ message: `Plan made for ${planDayLabel(date)}${invited.length ? `. ${invited.length} invited` : ''}`, icon: 'calendar' });
      setNote('');
      setPicked(null);
      onClose();
    } catch {
      toast({ message: 'Couldn’t make the plan. Check your connection and try again.', icon: 'alert-circle-outline' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <Pressable style={styles.scrim} onPress={onClose} accessibilityLabel="Close" />
      <View style={[styles.sheet, { paddingBottom: insets.bottom + 12 }]}>
        <View style={styles.head}>
          <Text style={styles.sheetTitle}>Plan a visit</Text>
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
          <Text style={styles.label}>Note (optional)</Text>
          <TextInput onChangeText={setNote} maxLength={200} placeholder="e.g. Meet at the front steps at 2" placeholderTextColor={colors.muted} style={[styles.input, noWebOutline]} accessibilityLabel="Plan note" />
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
          {saving ? <ActivityIndicator color={colors.white} /> : <Text style={styles.saveText}>Make plan{invited.length ? ` · invite ${invited.length}` : ''}</Text>}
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
