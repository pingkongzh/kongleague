// Offene Pflichtspiele im laufenden Monat für Admins: wem noch Spiele fehlen, gegen wen, und der Text zum Erinnern.
import { rankLeague } from '../rules/ranking';

/**
 * Leute, denen noch Pflichtspiele fehlen; wer am wenigsten gespielt hat, zuerst. Wer für den nächsten Monat nicht
 * angemeldet ist, fehlt hier, denn für diese Leute hat es keine Folgen (wie beim Monatswechsel).
 * @param running  { leagues: [{ id, playerIds }], matches }, siehe loadRunningMonth
 * @returns {{ player: object, played: number, missing: number, opponents: string[] }[]}
 *          opponents sind die Nicknames der Leute, gegen die das Spiel noch offen ist. Nach mehr als einem Forfait
 *          können es weniger sein als missing, dann sind die Pflichtspiele nicht mehr möglich.
 */
export function openRequiredGames({ players, running }) {
  const byId = Object.fromEntries(players.map((p) => [p.id, p]));
  return running.leagues
    .flatMap(({ id, playerIds }) =>
      rankLeague(playerIds, running.matches, { seed: id })
        .filter((r) => !r.meetsRequired && byId[r.playerId]?.status === 'active')
        .map((r) => ({
          player: byId[r.playerId],
          played: r.played,
          missing: r.requiredGames - r.played,
          opponents: running.matches
            .filter((m) => m.score1 === null && [m.player1Id, m.player2Id].includes(r.playerId))
            .map((m) => byId[m.player1Id === r.playerId ? m.player2Id : m.player1Id]?.nickname)
            .filter(Boolean),
        })),
    )
    .sort(
      (a, b) =>
        a.played - b.played || b.missing - a.missing || a.player.nickname.localeCompare(b.player.nickname, 'de'),
    );
}

/** Reichen die offenen Spiele nicht mehr für die Pflichtspiele? */
export const outOfReach = ({ missing, opponents }) => missing > opponents.length;

/**
 * Von einem Admin für den kommenden Monat gesperrt: spielt den laufenden noch fertig. Wer gesperrt und in keiner Liga
 * ist, sitzt die Sperre schon im laufenden Monat ab und fehlt hier.
 */
export function bannedByAdmin(players, activeMemberIds) {
  return players
    .filter((p) => p.status === 'blocked' && activeMemberIds.has(p.id))
    .sort((a, b) => a.nickname.localeCompare(b.nickname, 'de'));
}

const list = new Intl.ListFormat('de-CH', { type: 'conjunction' });

/** „Finn, Milo und Maxi“ */
export const nameList = (names) => list.format(names);

const dayFormatter = new Intl.DateTimeFormat('de-CH', {
  timeZone: 'Europe/Zurich',
  weekday: 'long',
  day: 'numeric',
  month: 'long',
});

/** Freundliche Erinnerung für WhatsApp; month und nextMonth sind Monatsnamen. */
export function reminderText({ from, entry, month, nextMonth, deadline }) {
  const { player, missing, opponents } = entry;
  const games = missing === 1 ? 'fehlt dir noch 1 Pflichtspiel' : `fehlen dir noch ${missing} Pflichtspiele`;
  const open = opponents.length === 1 ? 'Offen ist dein Spiel' : 'Offen sind deine Spiele';
  return [
    `Hoi ${player.nickname}, kleine Erinnerung: Im ${month} ${games}.`,
    opponents.length > 0 && `${open} gegen ${nameList(opponents)}.`,
    `Zeit hast du bis ${dayFormatter.format(deadline)}, 22 Uhr, dann bist du auch im ${nextMonth} dabei.`,
    `Liebe Grüsse, ${from}`,
  ]
    .filter(Boolean)
    .join(' ');
}

const QUIET_MS = 7 * 24 * 60 * 60 * 1000;

/** Seit mindestens 7 Tagen nicht online. Ohne Angabe: nein. */
export function isQuiet(lastOnline, now = new Date()) {
  return Boolean(lastOnline) && now - new Date(lastOnline) >= QUIET_MS;
}
