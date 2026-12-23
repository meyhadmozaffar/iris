import type { Plan } from './plans';
import { exhibitionById, userOf, venueById } from './store';

/** Where a show lives on the web beta, so a calendar event can link back to it. */
const WEB = 'https://meyhadmozaffar.github.io/iris';

/** How long a timed visit lasts in someone's calendar. */
const VISIT_HOURS = 2;

/** "2:00 PM" from "14:00". */
export function timeLabel(time: string) {
  const [h, m] = time.split(':').map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
}

/** Start and end as local Dates; a plan without a time is all day. */
export function planTimes(plan: Pick<Plan, 'date' | 'time'>) {
  const [y, mo, d] = plan.date.split('-').map(Number);
  if (!plan.time) return { allDay: true, start: new Date(y, mo - 1, d), end: new Date(y, mo - 1, d + 1) };
  const [h, mi] = plan.time.split(':').map(Number);
  return { allDay: false, start: new Date(y, mo - 1, d, h, mi), end: new Date(y, mo - 1, d, h + VISIT_HOURS, mi) };
}

/** Everything a calendar event needs: title, place, notes and a link back to the show. */
export function planEvent(plan: Plan, me: string) {
  const show = exhibitionById[plan.exhibitionId];
  const venue = show && venueById[show.venueId];
  const others = plan.going.filter((id) => id !== me).map((id) => userOf(id).name.split(' ')[0]);
  const url = `${WEB}/exhibition/${plan.exhibitionId}`;
  const notes = [
    others.length ? `With ${others.join(', ')}` : '',
    plan.note ? `“${plan.note}”` : '',
    `Planned on Iris: ${url}`,
  ].filter(Boolean).join('\n');
  return {
    title: `${show?.title ?? 'Exhibition visit'}${venue ? ` at ${venue.name}` : ''}`,
    location: venue ? `${venue.name}, ${venue.city.replace(', NYC', ', New York')}` : '',
    notes,
    url,
    ...planTimes(plan),
  };
}

/** What, if changed, should update an event already in someone's calendar. */
export function planSignature(plan: Plan) {
  return [plan.date, plan.time ?? '', plan.note, plan.exhibitionId].join('|');
}

const pad = (n: number) => String(n).padStart(2, '0');
const stamp = (d: Date, allDay: boolean) =>
  `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}${allDay ? '' : `T${pad(d.getHours())}${pad(d.getMinutes())}00`}`;

/** "Add to Google Calendar" link. Times are in the viewer's own time zone. */
export function googleCalendarUrl(plan: Plan, me: string) {
  const e = planEvent(plan, me);
  const q = new URLSearchParams({ action: 'TEMPLATE', text: e.title, dates: `${stamp(e.start, e.allDay)}/${stamp(e.end, e.allDay)}`, details: e.notes, location: e.location });
  return `https://calendar.google.com/calendar/render?${q.toString()}`;
}

const icsText = (s: string) => s.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1');

/** An .ics file for Apple Calendar, Outlook and others. The UID stays the same so re-adding replaces the old copy. */
export function planIcs(plan: Plan, me: string) {
  const e = planEvent(plan, me);
  const now = new Date();
  const utc = `${now.getUTCFullYear()}${pad(now.getUTCMonth() + 1)}${pad(now.getUTCDate())}T${pad(now.getUTCHours())}${pad(now.getUTCMinutes())}00Z`;
  const when = e.allDay ? [`DTSTART;VALUE=DATE:${stamp(e.start, true)}`, `DTEND;VALUE=DATE:${stamp(e.end, true)}`] : [`DTSTART:${stamp(e.start, false)}`, `DTEND:${stamp(e.end, false)}`];
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Iris//Plans//EN', 'METHOD:PUBLISH', 'BEGIN:VEVENT',
    `UID:${plan.id}@iris`, `DTSTAMP:${utc}`, ...when,
    `SUMMARY:${icsText(e.title)}`, `LOCATION:${icsText(e.location)}`, `DESCRIPTION:${icsText(e.notes)}`, `URL:${e.url}`,
    'END:VEVENT', 'END:VCALENDAR', '',
  ].join('\r\n');
}
