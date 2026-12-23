import { arrayRemove, arrayUnion, collection, deleteDoc, deleteField, doc, onSnapshot, setDoc, updateDoc } from 'firebase/firestore';
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { slotLabel } from './calendar';
import { syncDeviceCalendar } from './calendarDevice';
import { db } from './firebase';
import { useStore } from './store';

/** A part of the day, or an exact local time such as "14:00". Missing means any time. */
export type PlanTime = 'morning' | 'afternoon' | 'evening' | string;

/** One possible day and time for a visit. `date` is the local day, e.g. "2026-12-27". */
export interface Slot {
  date: string;
  time?: PlanTime;
}

export type Rsvp = 'going' | 'maybe' | 'no';

/** A friend outing to a show, stored under plans/{id}. */
export interface Plan extends Slot {
  id: string;
  hostId: string;
  exhibitionId: string;
  note: string;
  invited: string[];
  going: string[];
  maybe: string[];
  declined: string[];
  /** While the host hasn't settled on a time: 2–3 options people vote on. `date` is then the earliest. */
  options?: Slot[];
  /** Which options work for each person (indexes into `options`). */
  votes: Record<string, { picks: number[]; at: string }>;
  /** Another time someone proposed, one per person. */
  suggestions: Record<string, Slot & { at: string }>;
  createdAt: string;
}

interface Plans {
  /** Upcoming plans you can see: yours, ones you're invited to or answered, and ones hosted by people you follow. Soonest first. */
  plans: Plan[];
  /** Any plan by id, including ones you reached through a shared link. */
  planById: (id: string) => Plan | undefined;
  /** Plans you went to (answered Going, time set) in the last week, newest first: for the "Log your visit" reminder. */
  recent: Plan[];
  loaded: boolean;
  createPlan: (input: PlanInput & { exhibitionId: string }) => Promise<string>;
  /** The host changes the time (or options), note or who's invited. */
  updatePlan: (plan: Plan, input: PlanInput) => Promise<void>;
  /** The host settles on one time: an option, a suggestion, or anything else. */
  choose: (plan: Plan, slot: Slot) => Promise<void>;
  setRsvp: (plan: Plan, answer: Rsvp | null) => void;
  vote: (plan: Plan, picks: number[]) => void;
  suggest: (plan: Plan, slot: Slot) => Promise<void>;
  cancelPlan: (plan: Plan) => void;
}

export interface PlanInput {
  /** One time, or 2–3 options for friends to vote on. */
  slots: Slot[];
  note: string;
  invited: string[];
}

const PlansContext = createContext<Plans | null>(null);

/** Today as a local "YYYY-MM-DD", so plans compare by calendar day wherever the phone is. */
export function dayKey(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** "Today", "Tomorrow", or e.g. "Sat, Dec 27". */
export function planDayLabel(date: string) {
  const [y, m, d] = date.split('-').map(Number);
  const day = new Date(y, m - 1, d);
  const today = new Date();
  const diff = Math.round((new Date(y, m - 1, d).getTime() - new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime()) / 86400000);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Tomorrow';
  if (diff === -1) return 'Yesterday';
  return day.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

/** True while friends are still voting on options. */
export const undecided = (plan: Pick<Plan, 'options'>) => !!plan.options?.length;

/** "Tomorrow · 2:00 PM", or "3 options" while a time is being picked. */
export function planWhen(plan: Slot & Pick<Plan, 'options'>) {
  return undecided(plan) ? `${plan.options!.length} options` : slotLabel(plan);
}

/** Someone's answer, if any. */
export function rsvpOf(plan: Plan, uid: string): Rsvp | null {
  if (plan.going.includes(uid)) return 'going';
  if (plan.maybe.includes(uid)) return 'maybe';
  if (plan.declined.includes(uid)) return 'no';
  return null;
}

/** Fills in fields older plans don't have. */
const normalize = (id: string, d: Partial<Plan>): Plan => ({
  ...(d as Plan),
  id,
  invited: d.invited ?? [],
  going: d.going ?? [],
  maybe: d.maybe ?? [],
  declined: d.declined ?? [],
  votes: d.votes ?? {},
  suggestions: d.suggestions ?? {},
});

/** Firestore fields for a time (or options). Undefined values become deletes on update. */
function whenFields(slots: Slot[], forUpdate: boolean) {
  const sorted = [...slots].sort((a, b) => a.date.localeCompare(b.date));
  const clean = (s: Slot): Slot => (s.time ? { date: s.date, time: s.time } : { date: s.date });
  const del = forUpdate ? deleteField() : undefined;
  if (sorted.length > 1) {
    return { date: sorted[0].date, time: del, options: sorted.slice(0, 3).map(clean), votes: del, suggestions: del };
  }
  return { date: sorted[0].date, time: sorted[0].time ?? del, options: del, votes: del, suggestions: del };
}
const dropUndefined = (o: Record<string, unknown>) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined));

export function PlansProvider({ children }: { children: ReactNode }) {
  const { status, me, following } = useStore();
  const [all, setAll] = useState<Plan[]>([]);
  const [loaded, setLoaded] = useState(false);
  const signedIn = status === 'signedIn';

  useEffect(() => {
    if (!signedIn) return;
    return onSnapshot(
      collection(db, 'plans'),
      { includeMetadataChanges: true },
      (snap) => {
        setAll(snap.docs.map((d) => normalize(d.id, d.data() as Partial<Plan>)));
        // Calendar sync waits for the server's answer, so a half-loaded list never removes events.
        if (!snap.metadata.fromCache) setLoaded(true);
      },
      (e) => console.warn('Couldn’t load plans', e),
    );
  }, [signedIn, me]);

  // Keep events in the phone's calendar matching their plans (moved, cancelled, or left).
  useEffect(() => {
    if (loaded && me) void syncDeviceCalendar(all, me);
  }, [all, loaded, me]);

  const plans = useMemo(() => {
    const today = dayKey();
    const lastDay = (p: Plan) => (p.options?.length ? p.options.map((o) => o.date).sort().slice(-1)[0] : p.date);
    return all
      .filter((p) => lastDay(p) >= today && (p.hostId === me || rsvpOf(p, me) || p.invited.includes(me) || following.has(p.hostId)))
      .sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt));
  }, [all, me, following]);
  const recent = useMemo(() => {
    const today = dayKey();
    const [y, m, d] = today.split('-').map(Number);
    const weekAgo = dayKey(new Date(y, m - 1, d - 7));
    return all
      .filter((p) => !undecided(p) && rsvpOf(p, me) === 'going' && p.date <= today && p.date >= weekAgo)
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [all, me]);
  const byId = useMemo(() => new Map(all.map((p) => [p.id, p])), [all]);
  const planById = useCallback((id: string) => byId.get(id), [byId]);

  const createPlan = useCallback<Plans['createPlan']>(
    async ({ exhibitionId, slots, note, invited }) => {
      const id = `pl_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
      await setDoc(doc(db, 'plans', id), dropUndefined({
        hostId: me, exhibitionId, ...whenFields(slots, false), note: note.trim().slice(0, 200), invited: invited.filter((u) => u !== me).slice(0, 50),
        going: [me], maybe: [], declined: [], createdAt: new Date().toISOString(),
      }));
      return id;
    },
    [me],
  );
  const updatePlan = useCallback<Plans['updatePlan']>(
    async (plan, { slots, note, invited }) => {
      await updateDoc(doc(db, 'plans', plan.id), { ...whenFields(slots, true), note: note.trim().slice(0, 200), invited: invited.filter((u) => u !== me).slice(0, 50) });
    },
    [me],
  );
  const choose = useCallback<Plans['choose']>(async (plan, slot) => {
    await updateDoc(doc(db, 'plans', plan.id), whenFields([slot], true));
  }, []);
  const setRsvp = useCallback<Plans['setRsvp']>(
    (plan, answer) => {
      const field = (name: Rsvp) => (answer === name ? arrayUnion(me) : arrayRemove(me));
      updateDoc(doc(db, 'plans', plan.id), { going: field('going'), maybe: field('maybe'), declined: field('no') }).catch((e) => console.warn('Couldn’t answer plan', e));
    },
    [me],
  );
  // Someone who opened a shared link without being invited counts as "maybe" once they vote or suggest.
  const joinIfNew = useCallback((plan: Plan) => (plan.invited.includes(me) || rsvpOf(plan, me) ? {} : { maybe: arrayUnion(me) }), [me]);
  const vote = useCallback<Plans['vote']>(
    (plan, picks) => {
      updateDoc(doc(db, 'plans', plan.id), { [`votes.${me}`]: picks.length ? { picks, at: new Date().toISOString() } : deleteField(), ...joinIfNew(plan) }).catch((e) =>
        console.warn('Couldn’t vote', e),
      );
    },
    [me, joinIfNew],
  );
  const suggest = useCallback<Plans['suggest']>(
    async (plan, slot) => {
      await updateDoc(doc(db, 'plans', plan.id), { [`suggestions.${me}`]: { date: slot.date, ...(slot.time ? { time: slot.time } : {}), at: new Date().toISOString() }, ...joinIfNew(plan) });
    },
    [me, joinIfNew],
  );
  const cancelPlan = useCallback((plan: Plan) => {
    deleteDoc(doc(db, 'plans', plan.id)).catch((e) => console.warn('Couldn’t cancel plan', e));
  }, []);

  const value = useMemo(
    () => ({ plans, planById, recent, loaded, createPlan, updatePlan, choose, setRsvp, vote, suggest, cancelPlan }),
    [plans, planById, recent, loaded, createPlan, updatePlan, choose, setRsvp, vote, suggest, cancelPlan],
  );
  return <PlansContext.Provider value={value}>{children}</PlansContext.Provider>;
}

export function usePlans() {
  const ctx = useContext(PlansContext);
  if (!ctx) throw new Error('usePlans must be inside PlansProvider');
  return ctx;
}
