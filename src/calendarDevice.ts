// Web: browsers can't write to someone's calendar directly, so plans are added with a
// Google Calendar link or an .ics download instead (see PlanCalendarButton).
import type { Plan } from './plans';

export const deviceCalendar = false;
export const useSyncedPlanIds = (): Set<string> => new Set();
export async function addPlanToDevice(_plan: Plan, _me: string): Promise<'added' | 'denied' | 'failed'> {
  return 'failed';
}
export async function removePlanFromDevice(_planId: string) {}
export async function syncDeviceCalendar(_all: Plan[], _me: string) {}
