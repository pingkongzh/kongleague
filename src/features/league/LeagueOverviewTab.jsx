import { useMemo } from 'react';
import { computeStandings } from '../../lib/league';

export function LeagueOverviewTab({
  season,
  currentUser,
  playersById,
  daysRemaining,
  isCurrentUserPaused,
  onNavigateTab,
  onSelectMatchToRecord,
}) {
  const sortedLeagues = useMemo(
    () => [...(season?.leagues || [])].sort((a, b) => a.tier - b.tier),
    [season]
  );

  const myLeague = useMemo(
    () => sortedLeagues.find((l) => l.playerIds.includes(currentUser.id)) || sortedLeagues[0],
    [sortedLeagues, currentUser.id]
  );

  const myStandings = useMemo(
    () => (myLeague ? computeStandings(myLeague, season.matches || [], playersById) : []),
    [myLeague, season.matches, playersById]
  );

  const myRowIndex = myStandings.findIndex((r) => r.playerId === currentUser.id);
  const myRow = myRowIndex >= 0 ? myStandings[myRowIndex] : null;

  const myOpenMatches = useMemo(
    () =>
      (season.matches || []).filter(
        (m) =>
          m.score1 === null &&
          (m.player1Id === currentUser.id || m.player2Id === currentUser.id)
      ),
    [season.matches, currentUser.id]
  );

  const recentPlayedMatches = useMemo(
    () =>
      [...(season.matches || [])]
        .filter((m) => m.score1 !== null && m.score2 !== null)
        .reverse()
        .slice(0, 3),
    [season.matches]
  );

  const totalPlayedCount = useMemo(
    () =>
      (season.matches || []).filter((m) => m.score1 !== null && m.score2 !== null).length,
    [season.matches]
  );

  return (
    <div className="space-y-3.5">
      {/* Kompakte Kennzahlen */}
      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-xl border border-[#24272D] bg-[#181A1E] p-2.5 text-center">
          <div className="text-sm font-black text-[#F4ECC2]">
            {myLeague ? myLeague.name : isCurrentUserPaused ? 'Pause' : '–'}
          </div>
          <div className="mt-0.5 text-[10px] font-bold text-[#9CA3AF]">
            {myRow ? `Rang #${myRowIndex + 1} · ${myRow.points} Pkt.` : 'Monatsstatus'}
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigateTab('matches')}
          className="rounded-xl border border-[#DE754B]/35 bg-[#181A1E] p-2.5 text-center transition hover:border-[#DE754B]"
        >
          <div className="text-sm font-black text-[#DE754B]">
            {myOpenMatches.length}
          </div>
          <div className="mt-0.5 text-[10px] font-bold text-[#9CA3AF]">
            Meine offenen Spiele
          </div>
        </button>

        <div className="rounded-xl border border-[#24272D] bg-[#181A1E] p-2.5 text-center">
          <div className="text-sm font-black text-[#A8D0B1]">
            {daysRemaining}d
          </div>
          <div className="mt-0.5 text-[10px] font-bold text-[#9CA3AF]">
            Restzeit · {totalPlayedCount} gespielt
          </div>
        </div>
      </div>

      {/* Eigene Gruppe kompakt */}
      {myLeague && (
        <div className="rounded-2xl border border-[#24272D] bg-[#181A1E] p-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-black tracking-wide text-[#DE754B] uppercase">
              Deine Gruppe · {myLeague.name}
            </span>
            <button
              type="button"
              onClick={() => onNavigateTab('standings')}
              className="text-[11px] font-bold text-[#F4ECC2] underline"
            >
              Alle Tabellen →
            </button>
          </div>

          <div className="mt-2.5 divide-y divide-[#22252B] overflow-hidden rounded-xl border border-[#22252B] bg-[#131417]">
            {myStandings.map((row, idx) => {
              const isMe = row.playerId === currentUser.id;
              return (
                <div
                  key={row.playerId}
                  className={`flex items-center justify-between gap-2 px-3 py-2 text-xs ${
                    isMe ? 'bg-[#291711]' : ''
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="w-4 text-[11px] font-black text-[#9CA3AF]">
                      {idx + 1}.
                    </span>
                    <span className="truncate font-bold text-[#F3F4F6]">
                      {row.player?.nickname || 'Spieler'}
                    </span>
                  </div>
                  <span className="font-black text-[#F4ECC2]">{row.points} Pkt.</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Offene Spiele der aktuellen Nutzerin / des Nutzers */}
      {myOpenMatches.length > 0 && (
        <div className="rounded-2xl border border-[#24272D] bg-[#181A1E] p-3.5">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-black tracking-wide text-[#DE754B] uppercase">
              Offene Partien ({myOpenMatches.length})
            </span>
            <button
              type="button"
              onClick={() => onNavigateTab('matches')}
              className="text-[11px] font-bold text-[#F4ECC2] underline"
            >
              Alle Spiele
            </button>
          </div>
          <div className="space-y-1.5">
            {myOpenMatches.map((m) => {
              const oppId = m.player1Id === currentUser.id ? m.player2Id : m.player1Id;
              const opp = playersById[oppId];
              return (
                <div
                  key={m.id}
                  className="flex items-center justify-between gap-2 rounded-xl bg-[#131417] px-3 py-2 text-xs"
                >
                  <span className="truncate font-bold text-[#F3F4F6]">
                    vs. {opp?.nickname || 'Gegner'}
                  </span>
                  <button
                    type="button"
                    onClick={() => onSelectMatchToRecord?.(m)}
                    className="shrink-0 rounded-lg bg-[#DE754B] px-2.5 py-1 text-[10px] font-black text-[#060708]"
                  >
                    Resultat
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Letzte gespielte Resultate */}
      {recentPlayedMatches.length > 0 && (
        <div className="rounded-2xl border border-[#24272D] bg-[#181A1E] p-3.5">
          <div className="mb-2 text-xs font-black tracking-wide text-[#9CA3AF] uppercase">
            Aktuelle Resultate
          </div>
          <div className="space-y-1.5">
            {recentPlayedMatches.map((m) => (
              <div
                key={m.id}
                className="flex items-center justify-between gap-2 rounded-xl bg-[#131417] px-3 py-1.5 text-xs"
              >
                <span className="truncate text-[#D1D5DB]">
                  {playersById[m.player1Id]?.nickname} vs. {playersById[m.player2Id]?.nickname}
                </span>
                <span className="shrink-0 font-black text-[#F4ECC2]">
                  {m.score1} : {m.score2}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
