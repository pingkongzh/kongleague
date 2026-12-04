import { useState, useMemo } from 'react';
import { PlayerBadge } from '../../components/PlayerBadge';
import { WhatsAppActionButton } from '../../components/WhatsApp';
import { buildWhatsAppLink, getContextWhatsAppMessage } from '../../lib/whatsapp';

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
}) {
  const [showAllLeagues, setShowAllLeagues] = useState(false);

  const visibleMatches = useMemo(() => {
    if (showAllLeagues) return season.matches;
    return season.matches.filter(
      (m) => m.player1Id === currentUser.id || m.player2Id === currentUser.id
    );
  }, [season, currentUser.id, showAllLeagues]);

  const leaguesById = useMemo(() => {
    const map = {};
    season.leagues.forEach((l) => {
      map[l.id] = l;
    });
    return map;
  }, [season]);

  return (
    <div className="space-y-3">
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

      {visibleMatches.length === 0 ? (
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
            const opponent = m.player1Id === currentUser.id ? p2 : p1;
            const waText = opponent
              ? getContextWhatsAppMessage('league_match', currentUser, opponent, {
                  leagueName: league?.name,
                  seasonLabel: season.label,
                })
              : '';
            const waReminderText = opponent
              ? getContextWhatsAppMessage('league_reminder', currentUser, opponent, {
                  seasonLabel: season.label,
                  daysRemaining,
                })
              : '';

            return (
              <div
                key={m.id}
                className="rounded-2xl border border-[#24272D] bg-[#181A1E] p-3.5"
              >
                <div className="flex items-center justify-between text-[11px] text-[#8E95A2]">
                  <span className="font-bold text-[#DE754B]">{league?.name}</span>
                  <span>{isPlayed ? 'Gespielt' : 'Offen'}</span>
                </div>

                <div className="mt-2 flex items-center justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-extrabold text-[#F3F4F6]">
                      {p1?.nickname}
                    </div>
                    <div className="mt-0.5">
                      <PlayerBadge
                        player={p1}
                        season={season}
                      />
                    </div>
                  </div>

                  <div className="shrink-0 rounded-xl bg-[#111215] px-3 py-1.5 text-center ring-1 ring-[#2A2D35]">
                    {isPlayed ? (
                      <span className="text-sm font-black tracking-wider text-[#F4ECC2]">
                        {m.score1} : {m.score2}
                      </span>
                    ) : (
                      <span className="text-xs font-bold text-[#6B7280]">vs</span>
                    )}
                  </div>

                  <div className="min-w-0 flex-1 text-right">
                    <div className="truncate text-sm font-extrabold text-[#F3F4F6]">
                      {p2?.nickname}
                    </div>
                    <div className="mt-0.5 flex justify-end">
                      <PlayerBadge
                        player={p2}
                        season={season}
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
                  {!isPlayed && opponent && opponent.id !== currentUser.id && (
                    <>
                      <WhatsAppActionButton
                        phone={opponent.phone}
                        message={waText}
                        label="WhatsApp Termin"
                      />
                      {isEndOfMonthReminderWindow && (
                        <a
                          href={buildWhatsAppLink(opponent.phone, waReminderText)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="rounded-lg bg-amber-500/20 px-2.5 py-1.5 text-[11px] font-bold text-amber-300 ring-1 ring-amber-500/40"
                        >
                          ⏰ Erinnern
                        </a>
                      )}
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => onSelectMatchToRecord(m)}
                    className={`rounded-lg px-3 py-1.5 text-[11px] font-black transition ${
                      isPlayed
                        ? 'bg-[#252830] text-[#D1D5DB] hover:bg-[#30343E]'
                        : 'bg-[#DE754B] text-[#060708] hover:bg-[#E78760]'
                    }`}
                  >
                    {isPlayed ? 'Korrigieren' : 'Resultat eintragen'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
