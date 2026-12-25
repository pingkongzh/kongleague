// Registriert und zuletzt online: Anzeige und Sortierung der Mitgliederliste der Admins.
import { supabase } from './client';

export const MEMBER_SORTS = [
  { value: 'name', label: 'Name' },
  { value: 'online', label: 'Zuletzt online' },
  { value: 'offline', label: 'Lange nicht online' },
  { value: 'newest', label: 'Neu registriert' },
  { value: 'oldest', label: 'Zuerst registriert' },
];

/** Zeitpunkt der letzten Aktivität je Mitglied. Der Server gibt sie nur Admins. */
export async function loadLastOnline() {
  const { data, error } = await supabase.rpc('member_activity');
  if (error) throw error;
  return Object.fromEntries(data.map((row) => [row.profile_id, row.last_online_at]));
}

/** Sortierte Kopie. Wer keine Angabe hat, steht immer am Schluss; bei Gleichstand zählt der Name. */
export function sortMembers(players, sort, lastOnline = {}) {
  const byName = (a, b) => a.nickname.localeCompare(b.nickname, 'de');
  if (sort === 'name') return [...players].sort(byName);
  const online = sort === 'online' || sort === 'offline';
  const direction = sort === 'online' || sort === 'newest' ? -1 : 1;
  const time = (p) => Date.parse(online ? lastOnline[p.id] : p.createdAt);
  return [...players].sort((a, b) => {
    const [x, y] = [time(a), time(b)];
    if (Number.isNaN(x) || Number.isNaN(y)) return Number.isNaN(x) - Number.isNaN(y) || byName(a, b);
    return direction * (x - y) || byName(a, b);
  });
}

const zurichDate = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Zurich' });

/** Datum in Schweizer Zeit, z. B. 10.12.2026 */
export function formatDay(value) {
  const [year, month, day] = zurichDate.format(new Date(value)).split('-');
  return `${Number(day)}.${Number(month)}.${year}`;
}

/** heute, gestern, vor 5 Tagen; nach einem Monat das Datum */
export function lastOnlineText(value, now = new Date()) {
  if (!value) return 'unbekannt';
  const dayNumber = (d) => Date.parse(zurichDate.format(new Date(d))) / 86400000;
  const days = dayNumber(now) - dayNumber(value);
  if (days <= 0) return 'heute';
  if (days === 1) return 'gestern';
  return days <= 30 ? `vor ${days} Tagen` : `am ${formatDay(value)}`;
}
