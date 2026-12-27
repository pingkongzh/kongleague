// Registriert und zuletzt online: Anzeige und Sortierung der Mitgliederliste der Admins.
import { monthPhase } from '../rules/deadlines';
import { supabase } from './client';

export const MEMBER_SORTS = [
  { key: 'name', label: 'Name' },
  { key: 'online', label: 'Online' },
  { key: 'registered', label: 'Registriert' },
];

const zurichDate = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Zurich' });

/** Kalendertag in Schweizer Zeit, fortlaufend gezählt */
const dayNumber = (d) => Date.parse(zurichDate.format(new Date(d))) / 86400000;

/** Zeitpunkt der letzten Aktivität je Mitglied. Der Server gibt sie nur Admins. */
export async function loadLastOnline() {
  const { data, error } = await supabase.rpc('member_activity');
  if (error) throw error;
  return Object.fromEntries(data.map((row) => [row.profile_id, row.last_online_at]));
}

/**
 * Sortierte Kopie: nach Name von A bis Z, sonst das Neueste zuerst (umgekehrt mit reversed).
 * Wer keine Angabe hat, steht immer am Schluss; bei Gleichstand zählt der Name.
 */
export function sortMembers(players, { key, reversed = false }, lastOnline = {}) {
  const byName = (a, b) => a.nickname.localeCompare(b.nickname, 'de');
  if (key === 'name') return [...players].sort(byName);
  const direction = reversed ? 1 : -1;
  const time = (p) => Date.parse(key === 'online' ? lastOnline[p.id] : p.createdAt);
  return [...players].sort((a, b) => {
    const [x, y] = [time(a), time(b)];
    if (Number.isNaN(x) || Number.isNaN(y)) return Number.isNaN(x) - Number.isNaN(y) || byName(a, b);
    return direction * (x - y) || byName(a, b);
  });
}

/** Ab dem 4., also am dritten Tag nach dem Start, denn vorher ist es zu früh; ab dem 20. geht es um die Pflichtspiele. */
export function showNotOnline(activeSeason, now = new Date()) {
  return dayNumber(now) - dayNumber(activeSeason.createdAt) >= 3 && monthPhase(now, activeSeason.deadlines) === 'open';
}

/** Wer seit dem Zeitpunkt nie online war, am längsten Abwesende zuerst. */
export function notOnlineSince(players, since, lastOnline) {
  const time = (p) => (lastOnline[p.id] ? Date.parse(lastOnline[p.id]) : 0);
  return players
    .filter((p) => time(p) < since.getTime())
    .sort((a, b) => time(a) - time(b) || a.nickname.localeCompare(b.nickname, 'de'));
}

/** Nachricht für WhatsApp an jemanden, der den Start verpasst hat. */
export function welcomeText({ from, player, month }) {
  return (
    `Hoi ${player.nickname}, die KONGLeague läuft, und du bist im ${month} dabei. ` +
    `Gegen wen du spielst, siehst du hier: https://app.pingkong.club\n\nLiebe Grüsse, ${from}`
  );
}

/** Datum in Schweizer Zeit, z. B. 10.12.2026 */
export function formatDay(value) {
  const [year, month, day] = zurichDate.format(new Date(value)).split('-');
  return `${Number(day)}.${Number(month)}.${year}`;
}

/** heute, gestern, vor 5 Tagen; nach einem Monat das Datum */
export function lastOnlineText(value, now = new Date()) {
  if (!value) return 'unbekannt';
  const days = dayNumber(now) - dayNumber(value);
  if (days <= 0) return 'heute';
  if (days === 1) return 'gestern';
  return days <= 30 ? `vor ${days} Tagen` : `am ${formatDay(value)}`;
}
