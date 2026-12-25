import { useEffect, useMemo, useState } from 'react';
import { supabase } from '../backend/client';
import { playerStats } from '../backend/playerStats';
import { WhatsAppIcon } from '../components/WhatsApp';
import { CloseButton } from '../components/CloseButton';
import { ZoomableAvatar } from './AvatarZoom';
import { buildWhatsAppLink, getContextWhatsAppMessage } from '../lib/whatsapp';

/**
 * Spielerkarte: Liga, Klassierung, Siegquote und Duell über alle Monate,
 * letzte Liga-Spiele, dazu die gemeinsame Partie im laufenden Monat.
 */
export function PlayerCard({ player, me, playersById, seasons, activeSeasonId, onClose }) {
  const [matches, setMatches] = useState(null);
  const [leagueName, setLeagueName] = useState(null);
  const [myLeagueName, setMyLeagueName] = useState(null);
  const isMe = player.id === me.id;

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [games, membership] = await Promise.all([
        supabase
          .from('matches')
          .select('id, season_id, player1_id, player2_id, score1, score2, status, entered_at')
          .or(`player1_id.eq.${player.id},player2_id.eq.${player.id}`),
        activeSeasonId
          ? supabase
              .from('league_members')
              .select('profile_id, leagues(name)')
              .eq('season_id', activeSeasonId)
              .in('profile_id', [player.id, me.id])
          : Promise.resolve({ data: [] }),
      ]);
      if (cancelled) return;
      setMatches(
        (games.data || []).map((m) => ({
          id: m.id,
          seasonId: m.season_id,
          player1Id: m.player1_id,
          player2Id: m.player2_id,
          score1: m.score1,
          score2: m.score2,
          status: m.status,
          enteredAt: m.entered_at,
        })),
      );
      const leagueOf = (id) => (membership.data || []).find((m) => m.profile_id === id)?.leagues?.name || null;
      setLeagueName(leagueOf(player.id));
      setMyLeagueName(leagueOf(me.id));
    })();
    return () => {
      cancelled = true;
    };
  }, [player.id, me.id, activeSeasonId]);

  const stats = useMemo(() => {
    if (!matches) return null;
    const seasonsById = new Map(seasons.map((s) => [s.id, s]));
    return playerStats(player.id, me.id, matches, seasonsById);
  }, [matches, seasons, player.id, me.id]);

  const ourMatch =
    !isMe && activeSeasonId
      ? matches?.find((m) => m.seasonId === activeSeasonId && [m.player1Id, m.player2Id].includes(me.id))
      : null;
  const ourMonth = seasons.find((s) => s.id === activeSeasonId)?.label.split(' ')[0];
  // Das Duell erscheint erst, wenn beide schon gegeneinander gespielt haben
  const showDuel = isMe || stats?.duel.total > 0;
  const paused = player.status === 'paused' || player.status === 'blocked';

  return (
    <div onClick={onClose} className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-3 sm:items-center">
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[88dvh] w-full max-w-md flex-col gap-3 rounded-2xl border border-[#DE754B]/45 bg-[#14161A] p-4 shadow-2xl"
      >
        <div className="flex shrink-0 items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <ZoomableAvatar player={player} ringClass="ring-[#14161A]" />
            <div className="min-w-0">
              <h3 className="truncate text-base font-black text-[#F3F4F6]">{player.nickname}</h3>
              <div className="mt-1.5 flex flex-wrap gap-1">
                <span
                  className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                    leagueName ? 'bg-[#2C1912] text-[#F4ECC2] ring-1 ring-[#DE754B]/40' : 'bg-[#202329] text-[#9CA3AF]'
                  }`}
                >
                  {leagueName || (paused ? 'Pausiert' : 'Keine Liga')}
                </span>
                <span className="rounded bg-[#202329] px-1.5 py-0.5 text-[10px] font-bold text-[#D1D5DB]">
                  {player.sttClass}
                </span>
              </div>
            </div>
          </div>
          <CloseButton onClick={onClose} />
        </div>

        {/* Nur dieser Teil scrollt: Schliessen und WhatsApp bleiben auch auf kleinen Handys sichtbar */}
        <div className="min-h-0 space-y-3 overflow-y-auto">
          {!stats ? (
            <p className="py-4 text-center text-xs text-[#8E95A2]">Lädt …</p>
          ) : (
            <>
              {ourMatch && (
                <div className="flex items-center justify-between gap-2 rounded-xl border border-[#24272E] bg-[#0F1114] px-3 py-2.5 text-xs">
                  <span className="text-[#D1D5DB]">Euer {ourMonth}-Spiel</span>
                  <strong className="text-[#F3F4F6]">{ourMatchText(ourMatch, me.id)}</strong>
                </div>
              )}
              <div className={`grid gap-2 ${showDuel ? 'grid-cols-2' : ''}`}>
                <div className="rounded-xl border border-[#24272E] bg-[#0F1114] p-2.5 text-center">
                  <div className="text-[9px] font-bold tracking-wider text-[#8E95A2] uppercase">Siegquote</div>
                  <div className="mt-0.5 text-lg font-black text-[#F3F4F6]">
                    {stats.winRate !== null ? `${stats.winRate}%` : '–'}
                  </div>
                  <div className="text-[10px] text-[#8E95A2]">
                    {stats.wins} Siege · {stats.losses} Niederlagen
                  </div>
                </div>
                {showDuel && (
                  <div className="rounded-xl border border-[#24272E] bg-[#0F1114] p-2.5 text-center">
                    <div className="text-[9px] font-bold tracking-wider text-[#8E95A2] uppercase">
                      {isMe ? 'Liga-Spiele' : 'Duell vs. dich'}
                    </div>
                    <div className="mt-0.5 text-lg font-black text-[#6FB3A2]">
                      {isMe ? stats.total : `${stats.duel.viewerWins} : ${stats.duel.viewerLosses}`}
                    </div>
                    <div className="text-[10px] text-[#8E95A2]">
                      {isMe ? 'gesamt' : `${stats.duel.total}× gespielt, aus deiner Sicht`}
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-1.5 rounded-xl border border-[#DE754B]/25 bg-[#0F1114] p-3">
                <div className="text-[10px] font-black tracking-wider text-[#DE754B] uppercase">Letzte Liga-Spiele</div>
                {stats.recent.length === 0 ? (
                  <p className="text-[11px] text-[#8E95A2]">Noch keine Spiele.</p>
                ) : (
                  <ul className="space-y-1">
                    {stats.recent.map((g) => (
                      <li key={g.id} className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="min-w-0 truncate text-[#D1D5DB]">
                          vs.{' '}
                          <strong className="text-[#F3F4F6]">{playersById[g.opponentId]?.nickname || 'Spieler'}</strong>
                          <span className="ml-1 text-[10px] text-[#6B7280]">{g.seasonLabel}</span>
                        </span>
                        <span
                          className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-black ${
                            g.won ? 'bg-emerald-500/15 text-emerald-300' : 'bg-rose-500/15 text-rose-300'
                          }`}
                        >
                          {g.won ? 'Sieg' : 'Niederlage'} · {g.score}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </>
          )}
        </div>

        {!isMe && (
          <a
            href={buildWhatsAppLink(
              player.phone,
              getContextWhatsAppMessage(ourMatch?.status === 'open' ? 'card_match' : 'card_casual', me, player, {
                leagueName: myLeagueName,
                month: ourMonth,
              }),
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#1F3A2E] py-2.5 text-xs font-bold text-emerald-300 ring-1 ring-[#25D366]/35 transition hover:bg-[#27493A]"
          >
            <WhatsAppIcon className="h-4 w-4 text-[#25D366]" />
            <span>WhatsApp</span>
          </a>
        )}
      </div>
    </div>
  );
}

/** Stand der gemeinsamen Partie, aus Sicht des Betrachters. */
export function ourMatchText(match, viewerId) {
  if (match.score1 === null) return match.status === 'locked' ? 'nicht gespielt' : 'noch offen';
  const [own, other] = match.player1Id === viewerId ? [match.score1, match.score2] : [match.score2, match.score1];
  if (match.status === 'disputed') return `${own}:${other}, angefochten`;
  return `${own}:${other} ${own > other ? 'gewonnen' : 'verloren'}`;
}
