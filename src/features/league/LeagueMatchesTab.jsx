import { useState, useMemo } from 'react';
import { PlayerAvatar } from '../../components/PlayerAvatar';
import { PlayerBadge } from '../../components/PlayerBadge';
import { WhatsAppActionButton } from '../../components/WhatsApp';
import {
  buildWhatsAppLink,
  getContextWhatsAppMessage,
} from '../../lib/whatsapp';

// ============================================================================
// WEITERE TABS & MODALS (LIGA, HALLENTAGE, PARTIEN, ADMIN)
// ============================================================================

export function LeagueMatchesTab({
  season,
  currentUser,
  playersById,
  isEndOfMonthReminderWindow,
  daysRemaining,
  onSelectMatchToRecord,
  // Optional (neue App): beschreibt pro Partie Status und erlaubte Aktionen,
  // siehe src/backend/matchState.js. Ohne diese Angabe gilt das bisherige Verhalten.
  describeMatch,
  onDispute,
  // Optional (neue App): false, sobald keine Resultate mehr möglich sind, dann ohne WhatsApp-Knopf
  canArrange = true,
  // Optional (neue App): pro Spieler nur Nickname und Level, Namen öffnen das Profil, WhatsApp orange statt grün
  compactPlayers = false,
  onSelectMember,
  // Optional (neue App): eigener Titel, z. B. „Deine Spiele im Januar“; dann nur die
  // eigenen Partien ohne Resultat, ohne Umschalten auf alle Ligen. Die gespielten
  // zeigt dort OwnResults (src/app/RecentResults.jsx) in kompakten Zeilen.
  title = '',
  // Optional (neue App): kurzer Zusatz rechts neben dem Titel, z. B. die Frist
  titleNote = '',
}) {
  const [showAllLeagues, setShowAllLeagues] = useState(false);

  const visibleMatches = useMemo(() => {
    if (showAllLeagues) return season.matches;
    return season.matches.filter(
      (m) =>
        (m.player1Id === currentUser.id || m.player2Id === currentUser.id) &&
        !(title && m.score1 !== null && m.score2 !== null),
    );
  }, [season, currentUser.id, showAllLeagues, title]);

  const leaguesById = useMemo(() => {
    const map = {};
    season.leagues.forEach((l) => {
      map[l.id] = l;
    });
    return map;
  }, [season]);

  return (
    <div className="space-y-3">
      {title ? (
        <div className="flex items-baseline justify-between gap-2 text-xs text-[#9CA3AF]">
          <h2 className="font-bold">{title}</h2>
          {titleNote && <span>{titleNote}</span>}
        </div>
      ) : (
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-[#9CA3AF]">
            {showAllLeagues ? 'Alle Spiele im Monat' : 'Deine Liga-Spiele'} (
            {visibleMatches.length})
          </span>
          <button
            type="button"
            onClick={() => setShowAllLeagues((v) => !v)}
            className="text-xs font-bold text-[#DE754B] underline"
          >
            {showAllLeagues ? 'Nur meine Spiele' : 'Alle Ligen zeigen'}
          </button>
        </div>
      )}

      {visibleMatches.length === 0 && title ? null : visibleMatches.length ===
        0 ? (
        <div className="rounded-2xl border border-[#24272D] bg-[#181A1E] p-5 text-center text-xs text-[#9CA3AF]">
          Keine Liga-Spiele in dieser Ansicht vorhanden.
        </div>
      ) : (
        <div className="space-y-2.5">
          {visibleMatches.map((m) => {
            const p1 = playersById[m.player1Id];
            const p2 = playersById[m.player2Id];
            const league = leaguesById[m.leagueId];
            const isPlayed = m.score1 !== null && m.score2 !== null;
            const state = describeMatch
              ? describeMatch(m)
              : {
                  label: isPlayed ? 'Gespielt' : 'Offen',
                  tone: isPlayed ? 'done' : 'open',
                  canRecord: true,
                  recordLabel: isPlayed ? 'Korrigieren' : 'Resultat eintragen',
                  canDispute: false,
                  note: '',
                };
            const opponent = m.player1Id === currentUser.id ? p2 : p1;
            const waText = opponent
              ? getContextWhatsAppMessage(
                  // Neue App: derselbe Text wie auf der Spielerkarte
                  compactPlayers ? 'card_match' : 'league_match',
                  currentUser,
                  opponent,
                  {
                    leagueName: league?.name,
                    seasonLabel: season.label,
                    month: season.label.split(' ')[0],
                  },
                )
              : '';
            const waReminderText = opponent
              ? getContextWhatsAppMessage(
                  'league_reminder',
                  currentUser,
                  opponent,
                  {
                    seasonLabel: season.label,
                    daysRemaining,
                  },
                )
              : '';

            return (
              <div
                key={m.id}
                className="rounded-2xl border border-[#24272D] bg-[#181A1E] p-3.5"
              >
                <div className="flex items-center justify-between text-[11px] text-[#8E95A2]">
                  <span className="font-bold text-[#DE754B]">
                    {league?.name}
                  </span>
                  <span
                    className={
                      state.tone === 'warn'
                        ? 'rounded bg-amber-500/20 px-1.5 py-0.5 font-bold text-amber-300'
                        : ''
                    }
                  >
                    {state.label}
                  </span>
                </div>

                <div className="mt-2 flex items-center justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    {compactPlayers ? (
                      <MatchPlayer
                        player={p1}
                        season={season}
                        onSelectMember={onSelectMember}
                      />
                    ) : (
                      <>
                        {onSelectMember && p1 ? (
                          <button
                            type="button"
                            onClick={() => onSelectMember(p1.id)}
                            className="max-w-full truncate text-sm font-extrabold text-[#F3F4F6] underline decoration-[#DE754B]/45 underline-offset-2"
                          >
                            {p1.nickname}
                          </button>
                        ) : (
                          <div className="truncate text-sm font-extrabold text-[#F3F4F6]">
                            {p1?.nickname}
                          </div>
                        )}
                        <div className="mt-0.5">
                          <PlayerBadge
                            player={p1}
                            season={season}
                            minimal={compactPlayers}
                          />
                        </div>
                      </>
                    )}
                  </div>

                  <div className="flex h-9 shrink-0 items-center justify-center rounded-xl bg-[#111215] px-3 leading-none ring-1 ring-[#2A2D35]">
                    {isPlayed ? (
                      <span className="-mr-[0.05em] text-sm leading-none font-black tracking-wider text-[#F4ECC2]">
                        {m.score1} : {m.score2}
                      </span>
                    ) : (
                      <span className="text-xs leading-none font-bold text-[#6B7280]">
                        VS
                      </span>
                    )}
                  </div>

                  <div className="min-w-0 flex-1 text-right">
                    {compactPlayers ? (
                      <MatchPlayer
                        player={p2}
                        season={season}
                        onSelectMember={onSelectMember}
                        alignRight
                      />
                    ) : (
                      <>
                        {onSelectMember && p2 ? (
                          <button
                            type="button"
                            onClick={() => onSelectMember(p2.id)}
                            className="max-w-full truncate text-sm font-extrabold text-[#F3F4F6] underline decoration-[#DE754B]/45 underline-offset-2"
                          >
                            {p2.nickname}
                          </button>
                        ) : (
                          <div className="truncate text-sm font-extrabold text-[#F3F4F6]">
                            {p2?.nickname}
                          </div>
                        )}
                        <div className="mt-0.5 flex justify-end">
                          <PlayerBadge
                            player={p2}
                            season={season}
                            minimal={compactPlayers}
                          />
                        </div>
                      </>
                    )}
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-end gap-2 empty:hidden">
                  {canArrange && !isPlayed && opponent && opponent.id !== currentUser.id && (
                    <>
                      <WhatsAppActionButton
                        phone={opponent.phone}
                        message={waText}
                        label={compactPlayers ? 'WhatsApp' : 'WhatsApp Termin'}
                        tone={compactPlayers ? 'outline' : 'green'}
                      />
                      {isEndOfMonthReminderWindow && (
                        <a
                          href={buildWhatsAppLink(
                            opponent.phone,
                            waReminderText,
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="rounded-lg bg-amber-500/20 px-2.5 py-1.5 text-[11px] font-bold text-amber-300 ring-1 ring-amber-500/40"
                        >
                          ⏰ Erinnern
                        </a>
                      )}
                    </>
                  )}
                  {state.canDispute && onDispute && (
                    <button
                      type="button"
                      onClick={() => onDispute(m)}
                      className="rounded-lg bg-amber-500/15 px-3 py-1.5 text-[11px] font-black text-amber-300 ring-1 ring-amber-500/40 transition hover:bg-amber-500/25"
                    >
                      Anfechten
                    </button>
                  )}
                  {state.canRecord && (
                    <button
                      type="button"
                      onClick={() => onSelectMatchToRecord(m)}
                      className={`rounded-lg px-3 py-1.5 text-[11px] font-black transition ${
                        isPlayed
                          ? 'bg-[#252830] text-[#D1D5DB] hover:bg-[#30343E]'
                          : 'bg-[#DE754B] text-[#060708] hover:bg-[#E78760]'
                      }`}
                    >
                      {state.recordLabel}
                    </button>
                  )}
                </div>
                {state.note && (
                  <p className="mt-2 text-right text-[10px] text-[#8E95A2]">
                    {state.note}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/**
 * Neue App: Spieler einer Partie mit Profilbild, Nickname und Klassierung.
 * Beide Seiten sind gleich aufgebaut, damit Namen und Klassierung auf einer Höhe stehen.
 */
function MatchPlayer({ player, season, onSelectMember, alignRight = false }) {
  if (!player) return null;
  const name = (
    <span className="max-w-full truncate text-sm font-extrabold text-[#F3F4F6] underline decoration-[#DE754B]/45 underline-offset-2">
      {player.nickname}
    </span>
  );
  return (
    <button
      type="button"
      onClick={() => onSelectMember?.(player.id)}
      className={`flex w-full min-w-0 items-center gap-2 text-left ${alignRight ? 'flex-row-reverse text-right' : ''}`}
    >
      <PlayerAvatar player={player} sizeClass="h-9 w-9 text-xs" />
      <span
        className={`flex min-w-0 flex-col gap-1 ${alignRight ? 'items-end' : 'items-start'}`}
      >
        {name}
        <PlayerBadge player={player} season={season} minimal />
      </span>
    </button>
  );
}
