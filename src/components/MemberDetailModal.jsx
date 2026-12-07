import { useMemo } from 'react';
import { PlayerAvatar } from './PlayerAvatar';
import { PlayerBadge } from './PlayerBadge';
import { WhatsAppIcon } from './WhatsApp';
import { DAYS_OF_WEEK } from '../lib/constants';
import { formatHallScheduleSummary, getNormalizedHallSchedule } from '../lib/players';
import { buildWhatsAppLink, getContextWhatsAppMessage } from '../lib/whatsapp';

// ============================================================================
// MITGLIED-DETAIL-MODAL
// ============================================================================

export function MemberDetailModal({
  player,
  currentUser,
  playersById,
  activeSeason,
  seasons,
  onClose,
  // Neue App: ohne Hallentage, Sprache und Spielstil (nicht im MVP)
  minimal = false,
}) {
  // Wird nur mit vorhandenem Spieler gerendert (siehe App.jsx)
  const isMe = player.id === currentUser.id;
  const scheduleSummary = formatHallScheduleSummary(player);
  const league = activeSeason?.leagues?.find((l) => l.playerIds.includes(player.id));

  const memberMetrics = useMemo(() => {
    const recentLeagueGames = [];
    let myWins = 0;
    let theirWins = 0;
    let leagueWins = 0;
    let leagueLosses = 0;
    const chronologicalSeasons = [...(seasons || [])].reverse();
    chronologicalSeasons.forEach((s) => {
      const seasonMatches = [...(s.matches || [])].reverse();
      seasonMatches.forEach((m) => {
        if (m.score1 === null || m.score2 === null) return;
        const p1Won = m.score1 > m.score2;
        if (m.player1Id === player.id) {
          if (p1Won) leagueWins += 1;
          else leagueLosses += 1;
          recentLeagueGames.push({
            id: `${s.id}-${m.id}`,
            opponentId: m.player2Id,
            seasonLabel: s.shortLabel || s.label || '',
            won: p1Won,
            score: `${m.score1}:${m.score2}`,
          });
        } else if (m.player2Id === player.id) {
          if (!p1Won) leagueWins += 1;
          else leagueLosses += 1;
          recentLeagueGames.push({
            id: `${s.id}-${m.id}`,
            opponentId: m.player1Id,
            seasonLabel: s.shortLabel || s.label || '',
            won: !p1Won,
            score: `${m.score2}:${m.score1}`,
          });
        }

        const involvesBoth =
          (m.player1Id === currentUser.id && m.player2Id === player.id) ||
          (m.player1Id === player.id && m.player2Id === currentUser.id);
        if (involvesBoth) {
          const iAmP1 = m.player1Id === currentUser.id;
          const iWon = (iAmP1 && p1Won) || (!iAmP1 && !p1Won);
          if (iWon) myWins += 1;
          else theirWins += 1;
        }
      });
    });

    const mySchedule = getNormalizedHallSchedule(currentUser);
    const theirSchedule = getNormalizedHallSchedule(player);
    const sharedDays = DAYS_OF_WEEK.filter(
      (d) => (mySchedule[d] || []).length > 0 && (theirSchedule[d] || []).length > 0
    );

    // recentLeagueGames ist nach Neuestem zuerst sortiert
    let streakType = null;
    let streakCount = 0;
    for (const g of recentLeagueGames) {
      const outcome = g.won ? 'W' : 'L';
      if (streakType === null) {
        streakType = outcome;
        streakCount = 1;
      } else if (streakType === outcome) {
        streakCount += 1;
      } else {
        break;
      }
    }

    const totalGames = leagueWins + leagueLosses;
    const winRate = totalGames > 0 ? Math.round((leagueWins / totalGames) * 100) : null;

    return {
      streakType,
      streakCount,
      myWins,
      theirWins,
      h2hTotal: myWins + theirWins,
      leagueWins,
      leagueLosses,
      sharedDays,
      totalGames,
      winRate,
      recentLeagueGames: recentLeagueGames.slice(0, 3),
    };
  }, [seasons, currentUser, player]);

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-3 backdrop-blur-xs sm:items-center"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-h-[88dvh] w-full max-w-md space-y-3 overflow-y-auto rounded-2xl border border-[#6FB3A2]/45 bg-[#14161A] p-4 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <PlayerAvatar
              player={player}
              sizeClass="h-14 w-14 text-base"
              isConnectAccent={player.connectOnly}
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <h3 className="truncate text-base font-black text-[#F3F4F6]">
                  {player.nickname}
                </h3>
              </div>
              {!minimal && (
                <div className="truncate text-xs text-[#9CA3AF]">
                  {player.firstName} {player.lastName}
                </div>
              )}
              <div className="mt-1.5 flex flex-wrap gap-1">
                {minimal && league && (
                  <span className="rounded bg-[#2C1912] px-1.5 py-0.5 text-[9px] font-bold text-[#F4ECC2] ring-1 ring-[#DE754B]/40">
                    {league.name}
                  </span>
                )}
                <PlayerBadge player={player} season={activeSeason} minimal={minimal} />
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="shrink-0 rounded-lg bg-[#202329] px-2.5 py-1 text-xs font-bold text-[#9CA3AF] hover:text-[#F4ECC2]"
          >
            ✕
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-xl border border-[#24272E] bg-[#0F1114] p-2.5 text-center">
            <div className="text-[9px] font-bold uppercase tracking-wider text-[#8E95A2]">
              Siegquote
            </div>
            <div className="mt-0.5 text-sm font-black text-[#F3F4F6]">
              {memberMetrics.winRate !== null ? `${memberMetrics.winRate}%` : '–'}
            </div>
            <div className="text-[10px] text-[#8E95A2]">
              {memberMetrics.leagueWins}S / {memberMetrics.leagueLosses}N
            </div>
          </div>

          <div className="rounded-xl border border-[#24272E] bg-[#0F1114] p-2.5 text-center">
            <div className="text-[9px] font-bold uppercase tracking-wider text-[#8E95A2]">
              {isMe ? 'Aktuelle Form' : 'Duell vs. Dich'}
            </div>
            <div className="mt-0.5 text-sm font-black text-[#6FB3A2]">
              {isMe
                ? memberMetrics.streakCount > 0
                  ? `${memberMetrics.streakCount}× ${
                      memberMetrics.streakType === 'W' ? 'Sieg' : 'Nied.'
                    }`
                  : '–'
                : `${memberMetrics.myWins} : ${memberMetrics.theirWins}`}
            </div>
            <div className="text-[10px] text-[#8E95A2]">
              {isMe
                ? `${memberMetrics.totalGames} Liga-Spiele`
                : memberMetrics.h2hTotal === 0
                ? 'Noch kein Duell'
                : `${memberMetrics.h2hTotal}× gespielt`}
            </div>
          </div>

          <div className="rounded-xl border border-[#24272E] bg-[#0F1114] p-2.5 text-center">
            <div className="text-[9px] font-bold uppercase tracking-wider text-[#8E95A2]">
              {isMe || minimal ? 'Spiele gesamt' : 'Überschneidung'}
            </div>
            <div className="mt-0.5 text-sm font-black text-[#DE754B]">
              {isMe || minimal
                ? `${memberMetrics.totalGames}`
                : memberMetrics.sharedDays.length > 0
                ? memberMetrics.sharedDays.join(', ')
                : '–'}
            </div>
            <div className="text-[10px] text-[#8E95A2]">
              {isMe || minimal
                ? 'Liga-Spiele'
                : memberMetrics.sharedDays.length > 0
                ? 'Gleiche Hallentage'
                : 'Andere Tage'}
            </div>
          </div>
        </div>

        <div className="space-y-1.5 rounded-xl border border-[#24272E] bg-[#0F1114] p-3 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[#8E95A2]">Liga-Status</span>
            <span className="font-bold text-[#F4ECC2]">
              {league
                ? `${league.name} (${memberMetrics.leagueWins}S / ${memberMetrics.leagueLosses}N gesamt)`
                : 'Nicht in der Liga'}
            </span>
          </div>
          {!minimal && (
            <div className="flex items-start justify-between gap-3">
              <span className="shrink-0 text-[#8E95A2]">Hallentage</span>
              <span className="text-right font-bold text-[#F4ECC2]">
                {scheduleSummary || 'Keine festen Tage hinterlegt'}
              </span>
            </div>
          )}
        </div>

        {memberMetrics.recentLeagueGames.length > 0 && (
          <div className="space-y-1.5 rounded-xl border border-[#DE754B]/25 bg-[#0F1114] p-3">
            <div className="text-[10px] font-black uppercase tracking-wider text-[#DE754B]">
              Letzte Liga-Spiele
            </div>
            <div className="space-y-1">
              {memberMetrics.recentLeagueGames.map((m) => {
                const opp = playersById?.[m.opponentId];
                return (
                  <div
                    key={m.id}
                    className="flex items-center justify-between text-[11px]"
                  >
                    <span className="truncate text-[#D1D5DB]">
                      vs. <strong className="text-[#F3F4F6]">{opp?.nickname || 'Spieler'}</strong>
                      {m.seasonLabel && (
                        <span className="ml-1 text-[10px] text-[#6B7280]">
                          ({m.seasonLabel})
                        </span>
                      )}
                    </span>
                    <span
                      className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-black ${
                        m.won
                          ? 'bg-emerald-500/15 text-emerald-300'
                          : 'bg-rose-500/15 text-rose-300'
                      }`}
                    >
                      {m.won ? 'Sieg' : 'Nied.'} · {m.score}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {!isMe && (
          <div className="pt-0.5">
            <a
              href={buildWhatsAppLink(
                player.phone,
                getContextWhatsAppMessage('league_table', currentUser, player, {
                  leagueName: league?.name,
                })
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-1.5 rounded-xl bg-[#1F3A2E] py-2.5 text-xs font-bold text-emerald-300 ring-1 ring-[#25D366]/35 transition hover:bg-[#27493A]"
            >
              <WhatsAppIcon className="h-4 w-4 text-[#25D366]" />
              <span>WhatsApp</span>
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
