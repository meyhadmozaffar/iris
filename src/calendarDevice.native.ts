// iPhone and Android: plans go straight into the phone's own calendar and stay in sync.
// We remember which event belongs to which plan, so when the plan's day, time or note
// changes the event is updated, and when it's cancelled (or you leave) the event is removed.
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Calendar from 'expo-calendar/legacy';
import { Platform } from 'react-native';
import { useSyncExternalStore } from 'react';

import { planEvent, planSignature } from './calendar';
import { undecided, type Plan } from './plans';

export const deviceCalendar = true;

const KEY = 'iris.calendarEvents.v1';
type Synced = Record<string, { eventId: string; sig: string }>;

let synced: Synced = {};
let ids = new Set<string>();
const listeners = new Set<() => void>();
const ready = AsyncStorage.getItem(KEY)
  .then((raw) => set(raw ? (JSON.parse(raw) as Synced) : {}, false))
  .catch(() => undefined);

function set(next: Synced, save = true) {
  synced = next;
  ids = new Set(Object.keys(next));
  listeners.forEach((l) => l());
  if (save) AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => undefined);
}

/** Plans that are in this phone's calendar. */
export function useSyncedPlanIds() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => ids,
  );
}

async function writableCalendarId() {
  if (Platform.OS === 'ios') return (await Calendar.getDefaultCalendarAsync()).id;
  const all = await Calendar.getCalendarsAsync(Calendar.EntityTypes.EVENT);
  const ok = all.filter((c) => c.allowsModifications);
  return (ok.find((c) => c.isPrimary) ?? ok[0])?.id;
}

const details = (plan: Plan, me: string) => {
  const e = planEvent(plan, me);
  return { title: e.title, location: e.location, notes: e.notes, url: e.url, startDate: e.start, endDate: e.end, allDay: e.allDay, timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone };
};

export async function addPlanToDevice(plan: Plan, me: string): Promise<'added' | 'denied' | 'failed'> {
  await ready;
  const { granted } = await Calendar.requestCalendarPermissionsAsync();
  if (!granted) return 'denied';
  try {
    const existing = synced[plan.id];
    if (existing) {
      await Calendar.updateEventAsync(existing.eventId, details(plan, me)).catch(async () => {
        // The person deleted it from their calendar app; add it again.
        const calendarId = await writableCalendarId();
        if (!calendarId) throw new Error('no calendar');
        existing.eventId = await Calendar.createEventAsync(calendarId, details(plan, me));
      });
      set({ ...synced, [plan.id]: { eventId: existing.eventId, sig: planSignature(plan) } });
      return 'added';
    }
    const calendarId = await writableCalendarId();
    if (!calendarId) return 'failed';
    const eventId = await Calendar.createEventAsync(calendarId, details(plan, me));
    set({ ...synced, [plan.id]: { eventId, sig: planSignature(plan) } });
    return 'added';
  } catch (e) {
    console.warn('Couldn’t add to calendar', e);
    return 'failed';
  }
}

export async function removePlanFromDevice(planId: string) {
  await ready;
  const entry = synced[planId];
  if (!entry) return;
  const { [planId]: _, ...rest } = synced;
  set(rest);
  await Calendar.deleteEventAsync(entry.eventId).catch(() => undefined);
}

/**
 * Keeps calendar events in step with plans. `all` is every plan in the database (not only
 * upcoming ones), so a plan that's simply in the past keeps its event.
 */
export async function syncDeviceCalendar(all: Plan[], me: string) {
  await ready;
  if (!Object.keys(synced).length) return;
  const { status } = await Calendar.getCalendarPermissionsAsync();
  if (status !== 'granted') return;
  const byId = new Map(all.map((p) => [p.id, p]));
  for (const [planId, entry] of Object.entries(synced)) {
    const plan = byId.get(planId);
    if (!plan || !plan.going.includes(me) || undecided(plan)) {
      await removePlanFromDevice(planId);
    } else if (entry.sig !== planSignature(plan)) {
      await addPlanToDevice(plan, me);
    }
  }
}
