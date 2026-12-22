import { arrayRemove, arrayUnion, collection, deleteDoc, doc, onSnapshot, setDoc, updateDoc } from 'firebase/firestore';
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { db } from './firebase';
import { useStore } from './store';

/** A friend outing to a show, stored under plans/{id}. `date` is the local day, e.g. "2026-12-27". */
export interface Plan {
  id: string;
  hostId: string;
  exhibitionId: string;
  date: string;
  note: string;
  invited: string[];
  going: string[];
  createdAt: string;
}

interface Plans {
  /** Upcoming plans you can see: yours, ones you're invited to or going to, and ones hosted by people you follow. Soonest first. */
  plans: Plan[];
  createPlan: (input: { exhibitionId: string; date: string; note: string; invited: string[] }) => Promise<void>;
  setGoing: (plan: Plan, going: boolean) => void;
  cancelPlan: (plan: Plan) => void;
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
  return day.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

export function PlansProvider({ children }: { children: ReactNode }) {
  const { status, me, following } = useStore();
  const [all, setAll] = useState<Plan[]>([]);
  const signedIn = status === 'signedIn';

  useEffect(() => {
    if (!signedIn) return;
    return onSnapshot(
      collection(db, 'plans'),
      (snap) => setAll(snap.docs.map((d) => ({ ...(d.data() as Omit<Plan, 'id'>), id: d.id }))),
      (e) => console.warn('Couldn’t load plans', e),
    );
  }, [signedIn, me]);

  const plans = useMemo(() => {
    const today = dayKey();
    return all
      .filter((p) => p.date >= today && (p.hostId === me || p.going.includes(me) || p.invited.includes(me) || following.has(p.hostId)))
      .sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt));
  }, [all, me, following]);

  const createPlan = useCallback<Plans['createPlan']>(
    async ({ exhibitionId, date, note, invited }) => {
      const id = `pl_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
      await setDoc(doc(db, 'plans', id), {
        hostId: me, exhibitionId, date, note: note.trim().slice(0, 200), invited: invited.filter((u) => u !== me).slice(0, 50), going: [me], createdAt: new Date().toISOString(),
      });
    },
    [me],
  );
  const setGoing = useCallback(
    (plan: Plan, going: boolean) => {
      updateDoc(doc(db, 'plans', plan.id), { going: going ? arrayUnion(me) : arrayRemove(me) }).catch((e) => console.warn('Couldn’t update plan', e));
    },
    [me],
  );
  const cancelPlan = useCallback((plan: Plan) => {
    deleteDoc(doc(db, 'plans', plan.id)).catch((e) => console.warn('Couldn’t cancel plan', e));
  }, []);

  const value = useMemo(() => ({ plans, createPlan, setGoing, cancelPlan }), [plans, createPlan, setGoing, cancelPlan]);
  return <PlansContext.Provider value={value}>{children}</PlansContext.Provider>;
}

export function usePlans() {
  const ctx = useContext(PlansContext);
  if (!ctx) throw new Error('usePlans must be inside PlansProvider');
  return ctx;
}
