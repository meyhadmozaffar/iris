import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ReactNode, useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Linking, Modal, Platform, Pressable, ScrollView, Share, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DAY_PARTS, DayPart, googleCalendarUrl, isDayPart, planIcs, planTimes, planUrl, slotLabel, timeLabel } from '../calendar';
import { addPlanToDevice, deviceCalendar, removePlanFromDevice, useSyncedPlanIds } from '../calendarDevice';
import { haptics } from '../feedback';
import { dayKey, Plan, planDayLabel, planWhen, Rsvp, rsvpOf, Slot, undecided, usePlans } from '../plans';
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

const firstName = (id: string, me: string) => (id === me ? 'You' : userOf(id).name.split(' ')[0]);
const firstNames = (ids: string[], me: string) => {
  // You first, then everyone else.
  const names = [...ids.filter((id) => id === me), ...ids.filter((id) => id !== me)].map((id) => firstName(id, me));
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

/** A small text button with an icon, used along the bottom of a plan card. */
function LinkButton({ icon, label, onPress, a11y, busy }: { icon: keyof typeof Ionicons.glyphMap; label: string; onPress: () => void; a11y?: string; busy?: boolean }) {
  return (
    <Pressable onPress={onPress} disabled={busy} style={styles.linkBtn} accessibilityRole="button" accessibilityLabel={a11y ?? label}>
      <Ionicons name={icon} size={15} color={colors.iris700} />
      <Text style={styles.linkText}>{label}</Text>
    </Pressable>
  );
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
      <LinkButton icon={inCalendar ? 'checkmark-circle' : 'calendar-outline'} label={inCalendar ? 'In your calendar' : 'Add to calendar'} onPress={add} busy={busy} />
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
            <Text style={styles.linkText}>Google Calendar</Text>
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
            <Text style={styles.linkText}>Apple Calendar or Outlook (.ics)</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

/** Invite people who aren't on Iris yet: iMessage, WhatsApp and so on, with a link to the plan. */
function SharePlanButton({ plan }: { plan: Plan }) {
  const toast = useToast();
  const share = async () => {
    const show = exhibitionById[plan.exhibitionId];
    const venue = show && venueById[show.venueId];
    const when = undecided(plan) ? ' Pick a time that works for you.' : ` ${slotLabel(plan)}.`;
    const message = `Want to see ${show?.title ?? 'a show'}${venue ? ` at ${venue.name}` : ''} with me?${when} Join the plan on Iris: ${planUrl(plan.id)}`;
    if (Platform.OS !== 'web') {
      await Share.share({ message }).catch(() => undefined);
      return;
    }
    const nav = typeof navigator === 'undefined' ? undefined : navigator;
    if (nav?.share) {
      try {
        await nav.share({ text: message });
        return;
      } catch (e) {
        if ((e as Error).name === 'AbortError') return;
      }
    }
    try {
      await nav?.clipboard.writeText(message);
      toast({ message: 'Invite copied. Paste it into iMessage or WhatsApp.', icon: 'copy-outline' });
    } catch {
      toast({ message: `Send this link: ${planUrl(plan.id)}`, icon: 'link-outline' });
    }
  };
  return <LinkButton icon="share-outline" label="Share" a11y="Share plan" onPress={share} />;
}

const RSVP: { key: Rsvp; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { key: 'going', label: 'Going', icon: 'checkmark-circle' },
  { key: 'maybe', label: 'Maybe', icon: 'help-circle' },
  { key: 'no', label: 'Can’t go', icon: 'close-circle' },
];

/** Who's going, who might come and who can't. */
function answersLine(plan: Plan, me: string) {
  const going = plan.going.filter((id) => userById[id] || id === me);
  const parts = [going.length ? `${firstNames(going, me)} ${going.length === 1 && going[0] !== me ? 'is' : 'are'} going` : 'No one yet'];
  if (plan.maybe.length) parts.push(`Maybe: ${firstNames(plan.maybe, me)}`);
  if (plan.declined.length) parts.push(`${plan.declined.length} can’t`);
  return parts.join(' · ');
}

/** One plan: when, host and note, options to vote on, answers, suggestions, and actions. */
const DISMISSED_KEY = 'iris.logReminders.v1';

/**
 * Group visits that have ended (you were going, the time has passed, within the last week)
 * and that you haven't logged or dismissed yet.
 */
export function usePlansToLog() {
  const { me, posts } = useStore();
  const { recent } = usePlans();
  const [dismissed, setDismissed] = useState<string[] | null>(null);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    AsyncStorage.getItem(DISMISSED_KEY)
      .then((raw) => setDismissed(raw ? (JSON.parse(raw) as string[]) : []))
      .catch(() => setDismissed([]));
    // Re-check every minute so the reminder appears once the visit's time is over.
    const timer = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(timer);
  }, []);
  const toLog = useMemo(() => {
    if (!dismissed) return [];
    return recent.filter((plan) => {
      const { start, end } = planTimes(plan);
      if (end.getTime() > now || dismissed.includes(plan.id)) return false;
      const dayStart = new Date(start.getFullYear(), start.getMonth(), start.getDate()).getTime();
      // Already logged: a visit to this show dated on or after the plan's day.
      return !posts.some((p) => p.userId === me && p.status === 'seen' && p.exhibitionId === plan.exhibitionId && new Date(p.visitedAt ?? p.createdAt).getTime() >= dayStart);
    });
  }, [recent, dismissed, now, posts, me]);
  const dismiss = useCallback((id: string) => {
    setDismissed((d) => {
      const next = [...(d ?? []).filter((x) => x !== id), id].slice(-100);
      AsyncStorage.setItem(DISMISSED_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);
  return { toLog, dismiss };
}

/** Home's nudge after a group visit: looks like a plan card, with "Log your visit" instead of answers. */
export function LogReminderCard({ plan, onDismiss }: { plan: Plan; onDismiss: () => void }) {
  const { me } = useStore();
  const exhibition = exhibitionById[plan.exhibitionId];
  const others = plan.going.filter((id) => id !== me && (userById[id] || id === plan.hostId));
  if (!exhibition) return null;
  const log = () => {
    haptics.tap();
    router.push({ pathname: '/log', params: { exhibitionId: exhibition.id, visitedOn: plan.date, with: others.join(',') } });
  };
  return (
    <Pressable style={[styles.card, styles.reminder]} onPress={log} accessibilityRole="button" accessibilityLabel={`Log your visit to ${exhibition.title}`}>
      <View style={styles.cardTop}>
        <View style={[styles.day, styles.dayDone]}>
          <Ionicons name="checkmark-circle" size={14} color={colors.goldInk} />
          <Text style={[styles.dayText, { color: colors.goldInk }]}>{planWhen(plan)}</Text>
        </View>
        <Pressable onPress={onDismiss} hitSlop={10} accessibilityRole="button" accessibilityLabel="Dismiss reminder">
          <Ionicons name="close" size={18} color={colors.muted} />
        </Pressable>
      </View>
      <Text style={styles.cardTitle} numberOfLines={2}>
        {exhibition.title}
        <Text style={styles.cardVenue}> · {venueById[exhibition.venueId]?.name}</Text>
      </Text>
      <Text style={styles.host}>How was it? Log your visit while it’s fresh.</Text>
      {others.length > 0 && (
        <View style={styles.withRow}>
          <Faces ids={others} size={24} />
          <Text style={styles.small} numberOfLines={1}>
            You went with {firstNames(others, me)}
          </Text>
        </View>
      )}
      <Pressable style={styles.logBtn} onPress={log} accessibilityRole="button" accessibilityLabel="Log your visit">
        <Ionicons name="checkmark-circle" size={16} color={colors.ink} />
        <Text style={styles.logBtnText}>Log your visit</Text>
      </Pressable>
    </Pressable>
  );
}

export function PlanCard({ plan, showTitle }: { plan: Plan; showTitle?: boolean }) {
  const { me } = useStore();
  const { setRsvp, cancelPlan, vote, choose } = usePlans();
  const toast = useToast();
  const [editing, setEditing] = useState(false);
  const [suggesting, setSuggesting] = useState(false);
  const exhibition = exhibitionById[plan.exhibitionId];
  const host = userOf(plan.hostId);
  const isHost = plan.hostId === me;
  const answer = rsvpOf(plan, me);
  const invitedMe = plan.invited.includes(me) && !answer;
  const open = undecided(plan);
  const myPicks = plan.votes[me]?.picks ?? [];
  const suggestions = Object.entries(plan.suggestions).filter(([uid]) => userById[uid] || uid === me);

  const answerPlan = (key: Rsvp) => {
    const next = answer === key ? null : key;
    setRsvp(plan, next);
    if (next !== 'going') void removePlanFromDevice(plan.id);
    haptics.tap();
    const label = { going: `You’re going${open ? '' : `: ${planWhen(plan)}`}`, maybe: 'Marked as maybe', no: 'Marked as can’t go' };
    toast({ message: next ? label[next] : 'Answer cleared', icon: next === 'going' ? 'checkmark-circle' : 'calendar-outline' });
  };
  const toggleVote = (i: number) => {
    haptics.tap();
    vote(plan, myPicks.includes(i) ? myPicks.filter((x) => x !== i) : [...myPicks, i].sort());
  };
  const settle = async (slot: Slot) => {
    try {
      await choose(plan, slot);
      haptics.success();
      toast({ message: `Time set: ${slotLabel(slot)}`, icon: 'calendar' });
    } catch {
      toast({ message: 'Couldn’t set the time. Try again.', icon: 'alert-circle-outline' });
    }
  };

  return (
    <Pressable style={styles.card} onPress={showTitle && exhibition ? () => router.push(`/exhibition/${exhibition.id}`) : undefined} accessibilityRole={showTitle ? 'button' : undefined}>
      <View style={styles.cardTop}>
        <View style={[styles.day, open && styles.dayOpen]}>
          <Ionicons name={open ? 'time-outline' : 'calendar'} size={14} color={open ? colors.iris700 : colors.white} />
          <Text style={[styles.dayText, open && { color: colors.iris700 }]}>{open ? 'Picking a time' : planWhen(plan)}</Text>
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

      {open && (
        <View style={styles.options}>
          <Text style={styles.small}>{isHost ? 'Pick the time when you’re ready:' : 'Tap the times that work for you:'}</Text>
          {plan.options!.map((o, i) => {
            const voters = Object.entries(plan.votes).filter(([, v]) => v.picks.includes(i)).map(([uid]) => uid);
            const mine = myPicks.includes(i);
            return (
              <View key={`${o.date}${o.time}`} style={[styles.option, mine && styles.optionOn]}>
                <Pressable
                  onPress={isHost ? undefined : () => toggleVote(i)}
                  disabled={isHost}
                  style={styles.optionMain}
                  accessibilityRole={isHost ? undefined : 'checkbox'}
                  accessibilityState={isHost ? undefined : { checked: mine }}
                  accessibilityLabel={`${slotLabel(o)}, ${voters.length} ${voters.length === 1 ? 'vote' : 'votes'}`}
                >
                  {!isHost && <Ionicons name={mine ? 'checkbox' : 'square-outline'} size={20} color={colors.iris700} />}
                  <Text style={styles.optionText}>{slotLabel(o)}</Text>
                  <Faces ids={voters} size={20} />
                  <Text style={styles.small}>{voters.length || ''}</Text>
                </Pressable>
                {isHost && (
                  <Pressable onPress={() => settle(o)} style={styles.pickBtn} accessibilityRole="button" accessibilityLabel={`Pick ${slotLabel(o)}`}>
                    <Text style={styles.pickText}>Pick</Text>
                  </Pressable>
                )}
              </View>
            );
          })}
        </View>
      )}

      {suggestions.length > 0 && (
        <View style={styles.options}>
          {suggestions.map(([uid, s]) => (
            <View key={uid} style={styles.suggestion}>
              <Ionicons name="swap-horizontal" size={15} color={colors.muted} />
              <Text style={[styles.small, { flex: 1 }]}>
                <Text style={{ fontWeight: '800', color: colors.ink }}>{firstName(uid, me)}</Text> suggested {slotLabel(s)}
              </Text>
              {isHost && (
                <Pressable onPress={() => settle(s)} style={styles.pickBtn} accessibilityRole="button" accessibilityLabel={`Use ${slotLabel(s)}`}>
                  <Text style={styles.pickText}>Use</Text>
                </Pressable>
              )}
            </View>
          ))}
        </View>
      )}

      <View style={styles.cardBottom}>
        <Faces ids={plan.going.filter((id) => userById[id] || id === me)} size={26} />
        <Text style={styles.goingText} numberOfLines={2}>{answersLine(plan, me)}</Text>
        {isHost && (
          <>
            <Pressable onPress={() => setEditing(true)} style={styles.ghostBtn} accessibilityRole="button" accessibilityLabel="Edit plan">
              <Text style={styles.ghostText}>Edit</Text>
            </Pressable>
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
          </>
        )}
      </View>

      {!isHost && (
        <View style={styles.rsvpRow}>
          {RSVP.map((r) => {
            const on = answer === r.key;
            return (
              <Pressable key={r.key} onPress={() => answerPlan(r.key)} style={[styles.rsvp, on && styles.rsvpOn]} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={r.label}>
                <Ionicons name={r.icon} size={15} color={on ? colors.white : colors.iris700} />
                <Text style={[styles.rsvpText, on && { color: colors.white }]}>{r.label}</Text>
              </Pressable>
            );
          })}
        </View>
      )}

      <View style={styles.links}>
        {!isHost && <LinkButton icon="time-outline" label={plan.suggestions[me] ? 'Change suggestion' : 'Suggest another time'} onPress={() => setSuggesting(true)} />}
        {(isHost || answer === 'going') && <SharePlanButton plan={plan} />}
        {answer === 'going' && !open && <PlanCalendarButton plan={plan} />}
      </View>

      {isHost && editing && <PlanSheet exhibitionId={plan.exhibitionId} plan={plan} visible onClose={() => setEditing(false)} />}
      {suggesting && <SuggestSheet plan={plan} onClose={() => setSuggesting(false)} />}
    </Pressable>
  );
}

/** Every half hour from 10 AM to 8 PM (gallery hours). */
const HALF_HOURS = Array.from({ length: 21 }, (_, i) => `${String(10 + Math.floor(i / 2)).padStart(2, '0')}:${i % 2 ? '30' : '00'}`);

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

function Chip({ label, on, onPress, a11y }: { label: string; on: boolean; onPress: () => void; a11y?: string }) {
  return (
    <Pressable onPress={onPress} style={[styles.chip, on && styles.chipOn]} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={a11y ?? label}>
      <Text style={[styles.chipText, on && { color: colors.white }]}>{label}</Text>
    </Pressable>
  );
}

/** Day chips, then Any time / Morning / Afternoon / Evening, with exact half hours on request. */
function SlotPicker({ value, onChange }: { value: Slot; onChange: (s: Slot) => void }) {
  const days = useMemo(() => nextDays(), []);
  const exactPicked = !!value.time && !isDayPart(value.time);
  const [exact, setExact] = useState(exactPicked);
  const set = (time?: string) => onChange({ date: value.date, time });
  return (
    <View>
      <Text style={styles.label}>When</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {days.map((d) => (
          <Chip key={d} label={planDayLabel(d)} on={d === value.date} onPress={() => onChange({ ...value, date: d })} />
        ))}
      </ScrollView>
      <Text style={styles.label}>Time</Text>
      <View style={styles.wrap}>
        <Chip
          label="Any time"
          on={!value.time && !exact}
          onPress={() => {
            setExact(false);
            set(undefined);
          }}
        />
        {(Object.keys(DAY_PARTS) as DayPart[]).map((p) => (
          <Chip
            key={p}
            label={DAY_PARTS[p].label}
            on={value.time === p}
            onPress={() => {
              setExact(false);
              set(p);
            }}
          />
        ))}
        <Chip label="Exact time…" a11y="Exact time" on={exact} onPress={() => setExact(true)} />
      </View>
      {exact && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }} style={{ marginTop: 8 }}>
          {HALF_HOURS.map((t) => (
            <Chip key={t} label={timeLabel(t)} on={value.time === t} onPress={() => set(t)} />
          ))}
        </ScrollView>
      )}
    </View>
  );
}

const slotKey = (s: Slot) => `${s.date}|${s.time ?? ''}`;

/** A bottom sheet frame shared by the plan and suggestion sheets. */
function Sheet({ title, onClose, children, footer }: { title: string; onClose: () => void; children: ReactNode; footer: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible animationType="slide" transparent onRequestClose={onClose}>
      <Pressable style={styles.scrim} onPress={onClose} accessibilityLabel="Close" />
      <View style={[styles.sheet, { paddingBottom: insets.bottom + 12 }]}>
        <View style={styles.head}>
          <Text style={styles.sheetTitle}>{title}</Text>
          <Pressable onPress={onClose} hitSlop={10} accessibilityRole="button" accessibilityLabel="Close">
            <Ionicons name="close" size={24} color={colors.iris700} />
          </Pressable>
        </View>
        <ScrollView keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
          {children}
        </ScrollView>
        {footer}
      </View>
    </Modal>
  );
}

/** "Suggest another time": a friend proposes a day and time; the host can use it in one tap. */
function SuggestSheet({ plan, onClose }: { plan: Plan; onClose: () => void }) {
  const { suggest } = usePlans();
  const toast = useToast();
  const mine = plan.suggestions[useStore().me];
  const [slot, setSlot] = useState<Slot>(mine ? { date: mine.date, time: mine.time } : { date: dayKey(), time: undefined });
  const [saving, setSaving] = useState(false);
  const save = async () => {
    setSaving(true);
    try {
      await suggest(plan, slot);
      haptics.success();
      toast({ message: `Suggested ${slotLabel(slot)}. ${userOf(plan.hostId).name.split(' ')[0]} can use it in one tap.`, icon: 'time-outline' });
      onClose();
    } catch {
      toast({ message: 'Couldn’t send your suggestion. Try again.', icon: 'alert-circle-outline' });
      setSaving(false);
    }
  };
  return (
    <Sheet
      title="Suggest another time"
      onClose={onClose}
      footer={
        <Pressable onPress={save} disabled={saving} style={[styles.save, saving && { opacity: 0.6 }]} accessibilityRole="button">
          {saving ? <ActivityIndicator color={colors.white} /> : <Text style={styles.saveText}>Suggest {slotLabel(slot)}</Text>}
        </Pressable>
      }
    >
      <SlotPicker value={slot} onChange={setSlot} />
    </Sheet>
  );
}

/**
 * Pick a day and time (or offer 2–3 options), add a note and invite friends. Friends who want to
 * see the show are invited by default. With `plan`, it edits that plan instead (the host only).
 */
export function PlanSheet({ exhibitionId, plan, visible, onClose }: { exhibitionId: string; plan?: Plan; visible: boolean; onClose: () => void }) {
  const { users, following, me } = useStore();
  const { createPlan, updatePlan } = usePlans();
  const toast = useToast();
  const wanters = useFriendsWhoWant(exhibitionId);
  const [slot, setSlot] = useState<Slot>(plan && !undecided(plan) ? { date: plan.date, time: plan.time } : { date: dayKey(), time: undefined });
  const [options, setOptions] = useState<Slot[]>(plan?.options ?? []);
  const [offering, setOffering] = useState(!!plan?.options?.length);
  const [note, setNote] = useState(plan?.note ?? '');
  const [picked, setPicked] = useState<string[] | null>(plan ? plan.invited : null);
  const [saving, setSaving] = useState(false);
  const invited = picked ?? wanters;
  // Friends who want to see it first, then everyone else you follow.
  const friends = useMemo(() => {
    const list = users.filter((u) => u.id !== me && following.has(u.id));
    return [...list.filter((u) => wanters.includes(u.id)), ...list.filter((u) => !wanters.includes(u.id))];
  }, [users, following, me, wanters]);
  if (!visible) return null;

  const toggle = (id: string) => setPicked(invited.includes(id) ? invited.filter((x) => x !== id) : [...invited, id]);
  const canAdd = options.length < 3 && !options.some((o) => slotKey(o) === slotKey(slot));
  const slots = offering ? options : [slot];
  const ready = offering ? options.length >= 2 : true;
  const save = async () => {
    if (!ready) return;
    setSaving(true);
    try {
      const when = offering ? `${options.length} options` : slotLabel(slot);
      if (plan) {
        await updatePlan(plan, { slots, note, invited });
        haptics.success();
        toast({ message: `Plan updated: ${when}`, icon: 'calendar' });
      } else {
        await createPlan({ exhibitionId, slots, note, invited });
        haptics.success();
        toast({ message: `Plan made: ${when}${invited.length ? `. ${invited.length} invited` : ''}`, icon: 'calendar' });
      }
      onClose();
    } catch {
      toast({ message: `Couldn’t ${plan ? 'save' : 'make'} the plan. Check your connection and try again.`, icon: 'alert-circle-outline' });
    } finally {
      setSaving(false);
    }
  };
  const label = plan ? 'Save changes' : `${offering ? 'Send options' : 'Make plan'}${invited.length ? ` · invite ${invited.length}` : ''}`;

  return (
    <Sheet
      title={plan ? 'Edit plan' : 'Plan a visit'}
      onClose={onClose}
      footer={
        <Pressable onPress={save} disabled={saving || !ready} style={[styles.save, (saving || !ready) && { opacity: 0.5 }]} accessibilityRole="button" accessibilityLabel={label}>
          {saving ? <ActivityIndicator color={colors.white} /> : <Text style={styles.saveText}>{ready ? label : 'Add at least 2 options'}</Text>}
        </Pressable>
      }
    >
      <SlotPicker value={slot} onChange={setSlot} />
      {offering ? (
        <View style={styles.offer}>
          <Text style={styles.label}>Options for friends ({options.length}/3)</Text>
          <View style={styles.wrap}>
            {options.map((o) => (
              <Pressable key={slotKey(o)} onPress={() => setOptions(options.filter((x) => x !== o))} style={styles.optionChip} accessibilityRole="button" accessibilityLabel={`Remove ${slotLabel(o)}`}>
                <Text style={styles.optionChipText}>{slotLabel(o)}</Text>
                <Ionicons name="close" size={14} color={colors.iris700} />
              </Pressable>
            ))}
          </View>
          <Pressable onPress={() => canAdd && setOptions([...options, slot])} disabled={!canAdd} style={[styles.addOption, !canAdd && { opacity: 0.45 }]} accessibilityRole="button" accessibilityLabel="Add this option">
            <Ionicons name="add" size={16} color={colors.iris700} />
            <Text style={styles.linkText}>Add {slotLabel(slot)}</Text>
          </Pressable>
          <LinkButton icon="radio-button-on" label="Just pick one time" onPress={() => setOffering(false)} />
        </View>
      ) : (
        <LinkButton icon="list-outline" label="Not sure? Offer 2–3 options" onPress={() => setOffering(true)} />
      )}
      <Text style={styles.label}>Note (optional)</Text>
      <TextInput defaultValue={plan?.note} onChangeText={setNote} maxLength={200} placeholder="e.g. Meet at the front steps" placeholderTextColor={colors.muted} style={[styles.input, noWebOutline]} accessibilityLabel="Plan note" />
      <Text style={styles.label}>Invite friends</Text>
      {friends.length === 0 && <Text style={styles.hint}>Follow friends to invite them, or share the plan by message once it’s made.</Text>}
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
    </Sheet>
  );
}

const styles = StyleSheet.create({
  face: { borderWidth: 2, borderColor: colors.white },
  wantRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 16, backgroundColor: colors.white, borderRadius: radius.md, padding: 10, borderWidth: 1, borderColor: colors.line },
  wantText: { flex: 1, color: colors.muted, fontSize: 14 },
  card: { backgroundColor: colors.white, borderRadius: radius.md, padding: 12, borderWidth: 1, borderColor: colors.line, marginBottom: 10 },
  cardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  day: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: colors.iris700, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 4 },
  dayOpen: { backgroundColor: colors.iris100 },
  dayDone: { backgroundColor: colors.beardSoft },
  reminder: { borderColor: colors.beard, borderWidth: 1.5 },
  withRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 },
  logBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: colors.beard, borderRadius: radius.pill, minHeight: 38, marginTop: 10 },
  logBtnText: { color: colors.ink, fontWeight: '800', fontSize: 14 },
  dayText: { color: colors.white, fontWeight: '800', fontSize: 13 },
  invited: { color: colors.iris700, fontWeight: '700', fontSize: 12 },
  cardTitle: { fontWeight: '800', color: colors.ink, fontSize: 15, marginTop: 8 },
  cardVenue: { fontWeight: '400', color: colors.muted },
  host: { color: colors.ink, marginTop: 6, fontSize: 14 },
  small: { color: colors.muted, fontSize: 13 },
  options: { marginTop: 10, gap: 6 },
  option: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: colors.line, borderRadius: radius.md, paddingLeft: 10, paddingRight: 6, minHeight: 44 },
  optionOn: { borderColor: colors.iris500, backgroundColor: colors.iris50 },
  optionMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8 },
  optionText: { flex: 1, fontWeight: '700', color: colors.ink, fontSize: 14 },
  pickBtn: { backgroundColor: colors.iris700, borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 6, marginLeft: 6 },
  pickText: { color: colors.white, fontWeight: '800', fontSize: 13 },
  suggestion: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 36 },
  cardBottom: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10 },
  goingText: { flex: 1, color: colors.muted, fontSize: 12 },
  ghostBtn: { borderWidth: 1.5, borderColor: colors.line, borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 6 },
  ghostText: { color: colors.muted, fontWeight: '700', fontSize: 13 },
  rsvpRow: { flexDirection: 'row', gap: 6, marginTop: 10 },
  rsvp: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, borderWidth: 1.5, borderColor: colors.iris300, borderRadius: radius.pill, minHeight: 36 },
  rsvpOn: { backgroundColor: colors.iris700, borderColor: colors.iris700 },
  rsvpText: { color: colors.iris700, fontWeight: '800', fontSize: 13 },
  links: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 16, marginTop: 6 },
  linkBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', paddingVertical: 8 },
  linkText: { color: colors.iris700, fontWeight: '700', fontSize: 13 },
  calMenu: { marginTop: 2, borderRadius: radius.md, backgroundColor: colors.iris50, borderWidth: 1, borderColor: colors.line, overflow: 'hidden' },
  calOption: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 10 },
  scrim: { flex: 1, backgroundColor: 'rgba(20,12,40,0.35)' },
  sheet: { maxHeight: '88%', backgroundColor: colors.white, borderTopLeftRadius: 20, borderTopRightRadius: 20, paddingHorizontal: 16, paddingTop: 14 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 },
  sheetTitle: { fontFamily: fonts.serif, fontSize: 22, fontWeight: '700', color: colors.ink },
  label: { fontWeight: '800', color: colors.ink, marginTop: 16, marginBottom: 8 },
  hint: { color: colors.muted, fontSize: 13 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderWidth: 1.5, borderColor: colors.iris300, borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 7 },
  chipOn: { backgroundColor: colors.iris700, borderColor: colors.iris700 },
  chipText: { fontWeight: '700', color: colors.iris700, fontSize: 13 },
  offer: { marginTop: 4 },
  optionChip: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.iris100, borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 7 },
  optionChipText: { fontWeight: '700', color: colors.iris700, fontSize: 13 },
  addOption: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', marginTop: 10, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.iris300, borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 7 },
  input: { borderWidth: 1, borderColor: colors.line, borderRadius: radius.md, padding: 12, fontSize: 15, color: colors.ink, backgroundColor: colors.iris50 },
  friend: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8 },
  friendName: { fontWeight: '700', color: colors.ink },
  friendNote: { color: colors.iris700, fontSize: 12, marginTop: 1 },
  save: { marginTop: 12, backgroundColor: colors.iris700, borderRadius: radius.pill, paddingVertical: 14, alignItems: 'center' },
  saveText: { color: colors.white, fontWeight: '800', fontSize: 16 },
});
