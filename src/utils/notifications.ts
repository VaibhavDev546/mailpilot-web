// Browser reminders fire only while a MailPilot tab is open; overdue ones fire on next load.
const KEY = 'mailpilot.reminders';
type Item = { at: number; body: string };
const timers: Record<string, number> = {};
const read = (): Record<string, Item> => JSON.parse(localStorage.getItem(KEY) ?? '{}');
const write = (v: Record<string, Item>) => localStorage.setItem(KEY, JSON.stringify(v));

function arm(id: string, { at, body }: Item) {
  clearTimeout(timers[id]);
  timers[id] = window.setTimeout(() => {
    if (at > Date.now()) return arm(id, { at, body });
    if ('Notification' in window && Notification.permission === 'granted') new Notification('Follow-up due', { body });
    const all = read(); delete all[id]; write(all);
  }, Math.min(Math.max(at - Date.now(), 0), 2 ** 31 - 1));
}

export async function initNotifications() { Object.entries(read()).forEach(([id, i]) => arm(id, i)); }

export type ReminderResult = 'scheduled' | 'denied' | 'past' | 'unavailable';

export async function scheduleFollowUpReminder(
  lead: { id: string; recruiterName: string; companyName: string }, when: Date,
): Promise<ReminderResult> {
  if (when.getTime() <= Date.now()) return 'past';
  if (!('Notification' in window)) return 'unavailable';
  if ((await Notification.requestPermission()) !== 'granted') return 'denied';
  const item = { at: when.getTime(), body: `${lead.recruiterName} at ${lead.companyName}` };
  write({ ...read(), [lead.id]: item });
  arm(lead.id, item);
  return 'scheduled';
}

export async function cancelFollowUpReminder(leadId: string) {
  clearTimeout(timers[leadId]);
  const all = read(); delete all[leadId]; write(all);
}
