import { useState } from 'react';
import { PlayerAvatar } from '../../components/PlayerAvatar';
import { WhatsAppActionButton } from '../../components/WhatsApp';
import { computeStandings, initiallyOpenLeague, promotionCandidateIndex } from '../../lib/league';
import { getContextWhatsAppMessage } from '../../lib/whatsapp';

export function LeagueStandingsTab({
  season,
  playersById,
  currentUser,
  onSelectMatchToRecord,
  // Optional (neue App): blendet „Resultat“ aus, wo man nicht eintragen darf
  canRecordMatch,
  // Optional (neue App): „Ändern“ auch bei gespielten Partien, für Admins
  canEditPlayed = false,
  onSelectMember,
  // Optional (neue App): Partien pro Liga zugeklappt, eigene Liga hervorgehoben
  collapsibleMatches = false,
  // Optional (neue App): Auf-/Abstiegsmarkierung erst nach dem ersten Resultat der Liga (#20)
  markersAfterFirstResult = false,
  // Optional (neue App): Klassierung neben dem Namen
  showLevel = false,
  // Optional (neue App): eigene Liga zuoberst und offen, die anderen darunter auf eine Zeile zugeklappt
  collapsibleLeagues = false,
  // Optional (neue App): false, WhatsApp steht dort im Spielerprofil
  showWhatsApp = true,
}) {
  const sortedLeagues = [...season.leagues].sort((a, b) => a.tier - b.tier);
  const [openLeagueIds, setOpenLeagueIds] = useState(() => new Set());
  const toggleLeague = (id) =>
    setOpenLeagueIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const canCollapse = collapsibleLeagues && sortedLeagues.length > 1;
  const homeLeague = initiallyOpenLeague(sortedLeagues, currentUser.id);
  const [expandedIds, setExpandedIds] = useState(() => new Set(homeLeague ? [homeLeague.id] : []));
  const allExpanded = sortedLeagues.every((l) => expandedIds.has(l.id));
  const toggleExpanded = (id) =>
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const toggleAll = () => setExpandedIds(new Set(allExpanded ? [homeLeague.id] : sortedLeagues.map((l) => l.id)));

  const Header = canCollapse ? 'button' : 'div';

  const ownFirst = canCollapse && homeLeague.playerIds.includes(currentUser.id);
  const controls = canCollapse && (
    <div key="controls" className={`flex items-center justify-between ${ownFirst ? 'pt-2' : ''}`}>
      <span className="text-xs text-[#8E95A2]">
        {ownFirst ? `Andere Ligen (${sortedLeagues.length - 1})` : `${sortedLeagues.length} Ligen`}
      </span>
      <button
        type="button"
        onClick={toggleAll}
        className="rounded-lg px-2 py-1.5 text-xs font-bold text-[#DE754B] transition hover:text-[#E78760]"
      >
        {!allExpanded ? 'Alle aufklappen' : ownFirst ? 'Nur meine zeigen' : 'Zuklappen'}
      </button>
    </div>
  );
  // Reihenfolge auf dem Bildschirm; null ist die Zeile mit „Alle aufklappen“
  const items = ownFirst
    ? [homeLeague, null, ...sortedLeagues.filter((l) => l.id !== homeLeague.id)]
    : [null, ...sortedLeagues];

  return (
    <div className={canCollapse ? 'space-y-2' : 'space-y-4'}>
      {items.map((league) => {
        if (!league) return controls;
        const idx = sortedLeagues.indexOf(league); // Auf- und Abstieg richten sich nach dem Rang der Liga
        const rows = computeStandings(league, season.matches, playersById);
        const hasUpper = idx > 0;
        const hasLower = idx < sortedLeagues.length - 1;
        const promotionIdx = hasUpper ? promotionCandidateIndex(rows) : -1;

        const leagueMatches = (season.matches || []).filter((m) => m.leagueId === league.id);
        const playedMatches = leagueMatches.filter((m) => m.score1 !== null && m.score2 !== null);
        const openMatches = leagueMatches.filter((m) => m.score1 === null || m.score2 === null);

        const isMyLeague = collapsibleMatches && league.playerIds.includes(currentUser.id);
        const matchesOpen = !collapsibleMatches || openLeagueIds.has(league.id);

        const expanded = !canCollapse || expandedIds.has(league.id);
        // Solange kein Resultat da ist, führt niemand: Die Zeile zeigt dann nur den Liganamen
        const leader = playedMatches.length > 0 ? rows[0] : null;

        if (!expanded) {
          return (
            <button
              key={league.id}
              type="button"
              onClick={() => toggleExpanded(league.id)}
              aria-expanded={false}
              className={`flex w-full items-center gap-3 rounded-2xl border bg-[#181A1E] px-3.5 py-2.5 text-left transition hover:border-[#DE754B]/50 ${
                isMyLeague ? 'border-[#DE754B]/70' : 'border-[#24272D]'
              }`}
            >
              <span className="w-14 shrink-0 text-xs font-black tracking-wide whitespace-nowrap text-[#DE754B] uppercase">
                {league.name}
              </span>
              {leader ? (
                <span className="flex min-w-0 flex-1 items-center gap-2">
                  <span className="shrink-0 text-[11px] font-semibold text-[#8E95A2]">1.</span>
                  <PlayerAvatar player={leader.player} sizeClass="h-6 w-6 text-[10px]" />
                  <span className="truncate text-xs font-bold text-[#F3F4F6]">
                    {leader.player?.nickname || 'Spieler'}
                  </span>
                  <span className="ml-auto shrink-0 text-xs font-black text-[#F4ECC2]">{leader.points} Pt.</span>
                </span>
              ) : (
                <span className="h-6 flex-1" />
              )}
              <span aria-hidden="true" className="shrink-0 text-[11px] text-[#DE754B]">
                ▼
              </span>
            </button>
          );
        }

        return (
          <div
            key={league.id}
            className={`overflow-hidden rounded-2xl border bg-[#181A1E] ${
              isMyLeague ? 'border-[#DE754B]/70 ring-1 ring-[#DE754B]/30' : 'border-[#24272D]'
            }`}
          >
            <Header
              className="flex w-full items-center justify-between border-b border-[#24272D] bg-[#1D2025] px-3.5 py-2.5 text-left"
              {...(canCollapse && {
                type: 'button',
                'aria-expanded': true,
                onClick: () => toggleExpanded(league.id),
              })}
            >
              <span className="text-xs font-black tracking-wide text-[#DE754B] uppercase">
                {league.name}
                {isMyLeague && (
                  <span className="ml-2 rounded bg-[#DE754B] px-1.5 py-0.5 text-[9px] font-black tracking-normal text-[#060708] normal-case">
                    Deine Liga
                  </span>
                )}
              </span>
              <span className="text-[11px] text-[#8E95A2]">
                {hasUpper ? '↑ Aufstieg' : ''} {hasUpper && hasLower ? '·' : ''} {hasLower ? '↓ Abstieg' : ''}
                {canCollapse && (
                  <span aria-hidden="true" className="ml-2.5 text-[#DE754B]">
                    ▲
                  </span>
                )}
              </span>
            </Header>

            <div className="divide-y divide-[#22252B]">
              {rows.map((r, pos) => {
                const showMarkers = !markersAfterFirstResult || playedMatches.length > 0;
                const isPromotion = showMarkers && pos === promotionIdx;
                const isRelegation = showMarkers && hasLower && pos === rows.length - 1 && rows.length > 1;
                const isMe = r.playerId === currentUser.id;

                return (
                  <div
                    key={r.playerId}
                    className={`flex items-center justify-between gap-2 px-3.5 py-2 ${isMe ? 'bg-[#291711]' : ''}`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-xs font-black ${
                          isPromotion
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : isRelegation
                              ? 'bg-rose-500/20 text-rose-300'
                              : 'bg-[#131417] text-[#9CA3AF]'
                        }`}
                      >
                        {pos + 1}
                      </span>

                      <button
                        type="button"
                        onClick={() => r.player && onSelectMember?.(r.player.id)}
                        className="flex min-w-0 items-center gap-2 text-left transition hover:opacity-85"
                      >
                        <PlayerAvatar
                          player={r.player}
                          sizeClass="h-6 w-6 text-[10px]"
                          isConnectAccent={r.player?.connectOnly}
                        />
                        <span className="truncate text-xs font-bold text-[#F3F4F6] underline decoration-[#DE754B]/50 underline-offset-2">
                          {r.player?.nickname || 'Spieler'}
                        </span>
                        {showLevel && r.player?.sttClass && (
                          <span className="shrink-0 rounded bg-[#131417] px-1.5 py-0.5 text-[9px] font-semibold text-[#9CA3AF]">
                            {r.player.sttClass}
                          </span>
                        )}
                        {isPromotion && <span className="text-[10px] font-black text-emerald-400">↑</span>}
                        {isRelegation && <span className="text-[10px] font-black text-rose-400">↓</span>}
                      </button>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <span
                        className={`text-[10px] font-semibold tabular-nums ${
                          r.meetsRequired ? 'text-[#8E95A2]' : 'text-amber-400'
                        }`}
                        title={`${r.played} von ${rows.length - 1} möglichen Spielen gespielt; für den Aufstieg braucht es ${r.requiredGames}`}
                      >
                        {r.played}/{rows.length - 1} Sp.
                      </span>
                      <div className="min-w-[3rem] rounded-lg bg-[#111215] px-1.5 py-1 text-center text-xs font-black whitespace-nowrap text-[#F4ECC2]">
                        {r.points} Pt.
                      </div>
                      {showWhatsApp && !isMe && r.player && (
                        <WhatsAppActionButton
                          phone={r.player.phone}
                          message={getContextWhatsAppMessage('league_table', currentUser, r.player, {
                            leagueName: league.name,
                          })}
                          label=""
                          compact
                          title={`${r.player.nickname} per WhatsApp anschreiben`}
                        />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {collapsibleMatches && (
              <button
                type="button"
                onClick={() => toggleLeague(league.id)}
                aria-expanded={matchesOpen}
                className="flex w-full items-center justify-between border-t border-[#24272D] bg-[#14161A] px-3.5 py-2.5 text-[11px] font-bold text-[#9CA3AF] transition hover:text-[#F4ECC2]"
              >
                <span>
                  Partien: {openMatches.length} offen · {playedMatches.length} gespielt
                </span>
                <span aria-hidden="true" className="text-[#DE754B]">
                  {matchesOpen ? '▲' : '▼'}
                </span>
              </button>
            )}

            {/* Partien der Gruppe: klar getrennt in offen & bereits gespielt */}
            {matchesOpen && (
              <div className="space-y-2.5 border-t border-[#24272D] bg-[#14161A] p-3">
                <div>
                  <div className="mb-1.5 flex items-center justify-between text-[10px] font-black tracking-wider text-[#DE754B] uppercase">
                    <span>
                      {season.status === 'completed' ? 'Nicht gespielt' : 'Offene Partien'} ({openMatches.length})
                    </span>
                  </div>

                  {openMatches.length === 0 ? (
                    <div className="rounded-xl bg-[#181A1E] px-3 py-2 text-[11px] text-[#A8D0B1]">
                      Alle Partien dieser Gruppe sind gespielt.
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      {openMatches.map((m) => {
                        const p1 = playersById[m.player1Id];
                        const p2 = playersById[m.player2Id];
                        return (
                          <div
                            key={m.id}
                            className="flex items-center justify-between gap-2 rounded-xl border border-[#22252B] bg-[#181A1E] px-3 py-2 text-xs"
                          >
                            <div className="flex min-w-0 items-center gap-1.5 font-bold text-[#F3F4F6]">
                              <button
                                type="button"
                                onClick={() => p1 && onSelectMember?.(p1.id)}
                                className="flex min-w-0 items-center gap-1.5 py-0.5 text-left transition hover:opacity-85"
                              >
                                <PlayerAvatar
                                  player={p1}
                                  sizeClass="h-5 w-5 text-[9px]"
                                  isConnectAccent={p1?.connectOnly}
                                />
                                <span className="truncate underline decoration-[#DE754B]/45 underline-offset-2">
                                  {p1?.nickname || 'Spieler 1'}
                                </span>
                              </button>
                              <span className="shrink-0 text-[10px] font-semibold text-[#6B7280]">vs.</span>
                              <button
                                type="button"
                                onClick={() => p2 && onSelectMember?.(p2.id)}
                                className="flex min-w-0 items-center gap-1.5 py-0.5 text-left transition hover:opacity-85"
                              >
                                <PlayerAvatar
                                  player={p2}
                                  sizeClass="h-5 w-5 text-[9px]"
                                  isConnectAccent={p2?.connectOnly}
                                />
                                <span className="truncate underline decoration-[#DE754B]/45 underline-offset-2">
                                  {p2?.nickname || 'Spieler 2'}
                                </span>
                              </button>
                            </div>
                            {(!canRecordMatch || canRecordMatch(m)) && (
                              <button
                                type="button"
                                onClick={() => onSelectMatchToRecord?.(m)}
                                className="shrink-0 rounded-lg bg-[#DE754B] px-2.5 py-1 text-[10px] font-black text-[#060708] transition hover:bg-[#E78760]"
                              >
                                Resultat
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between text-[10px] font-black tracking-wider text-[#9CA3AF] uppercase">
                    <span>Bereits gespielt ({playedMatches.length})</span>
                  </div>

                  {playedMatches.length === 0 ? (
                    <div className="rounded-xl bg-[#181A1E] px-3 py-2 text-[11px] text-[#8E95A2]">
                      Noch keine Partien eingetragen.
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      {playedMatches.map((m) => {
                        const p1 = playersById[m.player1Id];
                        const p2 = playersById[m.player2Id];
                        return (
                          <div
                            key={m.id}
                            className="flex items-center justify-between gap-2 rounded-xl bg-[#181A1E] px-3 py-1.5 text-xs"
                          >
                            <div className="flex min-w-0 items-center gap-1.5 text-[#D1D5DB]">
                              <button
                                type="button"
                                onClick={() => p1 && onSelectMember?.(p1.id)}
                                className="flex min-w-0 items-center gap-1.5 py-0.5 text-left font-bold text-[#F3F4F6] transition hover:opacity-85"
                              >
                                <PlayerAvatar
                                  player={p1}
                                  sizeClass="h-5 w-5 text-[9px]"
                                  isConnectAccent={p1?.connectOnly}
                                />
                                <span className="truncate underline decoration-[#DE754B]/45 underline-offset-2">
                                  {p1?.nickname || 'Spieler 1'}
                                </span>
                              </button>
                              <span className="shrink-0 text-[10px] text-[#6B7280]">vs.</span>
                              <button
                                type="button"
                                onClick={() => p2 && onSelectMember?.(p2.id)}
                                className="flex min-w-0 items-center gap-1.5 py-0.5 text-left font-bold text-[#F3F4F6] transition hover:opacity-85"
                              >
                                <PlayerAvatar
                                  player={p2}
                                  sizeClass="h-5 w-5 text-[9px]"
                                  isConnectAccent={p2?.connectOnly}
                                />
                                <span className="truncate underline decoration-[#DE754B]/45 underline-offset-2">
                                  {p2?.nickname || 'Spieler 2'}
                                </span>
                              </button>
                            </div>
                            <span className="shrink-0 rounded-lg bg-[#111215] px-2.5 py-0.5 text-[11px] font-black text-[#F4ECC2] ring-1 ring-[#2A2D35]">
                              {m.score1} : {m.score2}
                            </span>
                            {canEditPlayed && canRecordMatch?.(m) && (
                              <button
                                type="button"
                                onClick={() => onSelectMatchToRecord?.(m)}
                                className="shrink-0 py-0.5 text-[10px] font-bold text-[#DE754B] underline"
                              >
                                Ändern
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
