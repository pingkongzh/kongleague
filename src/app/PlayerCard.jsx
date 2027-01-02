import { useEffect, useMemo, useState } from 'react';
import { supabase } from '../backend/client';
import { monthLabel, toMatch } from '../backend/mapping';
import { cardOutlook } from '../backend/ownOutlook';
import { monthStanding, playerStats } from '../backend/playerStats';
import { useRunningMonth } from '../backend/useRunningMonth';
import { monthPhase } from '../rules/deadlines';
import { WhatsAppIcon } from '../components/WhatsApp';
import { CloseButton } from '../components/CloseButton';
import { RecentGames } from './RecentGames';
import { ZoomableAvatar } from './AvatarZoom';
import { buildWhatsAppLink, getContextWhatsAppMessage } from '../lib/whatsapp';
import { shortLevel } from './shortLevel';

/** Alles, was auf der Player Card steht: lädt die Partien der Person und ihrer Liga. stats: null, bis sie da sind. */
export function useCardData({ player, me, playersById, seasons, activeSeason, activeLeagues }) {
  const [matches, setMatches] = useState(null);
  const [leagueMatches, setLeagueMatches] = useState([]);
  const activeSeasonId = activeSeason?.id || null;
  const isMe = player.id === me.id;
  const league = activeLeagues.find((l) => l.playerIds.includes(player.id)) || null;
  const myLeague = activeLeagues.find((l) => l.playerIds.includes(me.id)) || null;
  const leagueId = league?.id || null;

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [own, inLeague] = await Promise.all([
        supabase.from('matches').select('*').or(`player1_id.eq.${player.id},player2_id.eq.${player.id}`),
        leagueId ? supabase.from('matches').select('*').eq('league_id', leagueId) : { data: [] },
      ]);
      if (cancelled) return;
      setMatches((own.data || []).map((m) => ({ ...toMatch(m), seasonId: m.season_id })));
      setLeagueMatches((inLeague.data || []).map(toMatch));
    })();
    return () => {
      cancelled = true;
    };
  }, [player.id, leagueId]);

  const stats = useMemo(() => {
    if (!matches) return null;
    const seasonsById = new Map(seasons.map((s) => [s.id, s]));
    return playerStats(player.id, me.id, matches, seasonsById);
  }, [matches, seasons, player.id, me.id]);

  const thisMonth = league && monthStanding(league, leagueMatches, player.id);
  // Gerechnet wie die Vorschau im Monats-Tab
  const players = useMemo(() => Object.values(playersById), [playersById]);
  const early = activeSeason && monthPhase(new Date(), activeSeason.deadlines) === 'open';
  const running = useRunningMonth(early ? null : activeSeasonId, players);
  const outlook = cardOutlook({ players, playerId: player.id, activeSeason, running });

  const ourMatch =
    !isMe && activeSeasonId
      ? matches?.find((m) => m.seasonId === activeSeasonId && [m.player1Id, m.player2Id].includes(me.id))
      : null;
  const ourMonth = seasons.find((s) => s.id === activeSeasonId)?.label.split(' ')[0];
  const paused = player.status === 'paused' || player.status === 'blocked';
  // Vor dem Ligastart ist niemand in einer Liga, dann bleibt nur das Level stehen
  const place = league?.name || (paused ? 'Pausiert' : activeSeasonId ? 'Keine Liga' : null);
  return { stats, thisMonth, outlook, ourMatch, ourMonth, isMe, league, myLeague, place };
}

/**
 * Spielerkarte im Stil von „Mein Profil“: grosses Bild, Liga und Klassierung, eine ruhige Liste und die
 * letzten Liga-Spiele. Zeilen ohne Inhalt fehlen. Die Prognose für den
 * kommenden Monat erscheint ab dem 20. und vor dem ersten Monat.
 *
 * @param activeSeason   laufender Monat oder null
 * @param activeLeagues  Ligen des laufenden Monats, siehe useLeagueData
 */
export function PlayerCard({ player, me, playersById, onClose, onSelectPlayer, ...data }) {
  const card = useCardData({ player, me, playersById, ...data });
  const { stats, isMe, league, place } = card;

  return (
    <div onClick={onClose} className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-3 sm:items-center">
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative flex max-h-[88dvh] w-full max-w-md flex-col gap-3 rounded-2xl border border-[#3A3F49] bg-[#181A1E] p-4 shadow-2xl"
      >
        <h2 className="sr-only">{isMe ? 'Meine Player Card' : 'Player Card'}</h2>
        <div className="absolute top-4 right-4 z-10">
          <CloseButton onClick={onClose} />
        </div>

        {/* Nur dieser Teil scrollt: Schliessen und WhatsApp bleiben auch auf kleinen Handys sichtbar */}
        <div className="min-h-0 overflow-y-auto">
          <div className="flex flex-col items-center pt-0.5 pb-5">
            <ZoomableAvatar player={player} ringClass="ring-[#181A1E]" sizeClass="h-24 w-24 text-3xl" />
            <h3 className="mt-4.5 max-w-full truncate text-xl font-black text-[#F3F4F6]">{player.nickname}</h3>
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              {place && <Badge quiet={!league}>{place}</Badge>}
              <Badge>{shortLevel(player.sttClass)}</Badge>
            </div>
          </div>

          {!stats ? (
            <p className="py-4 text-center text-xs text-[#8E95A2]">Lädt …</p>
          ) : (
            <div className="space-y-4">
              <CardRows card={card} me={me} player={player} />
              {stats.recent.length > 0 ? (
                <RecentGames games={stats.recent} playersById={playersById} onSelectPlayer={onSelectPlayer} />
              ) : (
                <p className="pb-2 text-center text-xs text-[#8E95A2]">Noch keine Liga-Spiele</p>
              )}
            </div>
          )}
        </div>

        {!isMe && <WhatsAppLink card={card} me={me} player={player} />}
      </div>
    </div>
  );
}

/** Die ruhige Liste. withPlace: mit dem Platz in der Liga; in der Suche steht die Tabelle gleich darunter. */
export function CardRows({ card, me, player, withPlace = true }) {
  const { stats, thisMonth, outlook, ourMatch, ourMonth, isMe } = card;
  if (!ourMatch && stats.total === 0 && !outlook) return null;
  return (
    <dl className="divide-y divide-[#24272D] rounded-xl border border-[#24272D] bg-[#0C0D10]">
      {ourMatch && <Row label={`Euer ${ourMonth}-Spiel`}>{ourMatchText(ourMatch, me.id)}</Row>}
      {!isMe && stats.duel.total > 0 && <Row label="Eure Duelle">{duelText(stats.duel, player.nickname)}</Row>}
      {withPlace && thisMonth && (
        <Row label={`${ourMonth} bisher`} detail={`${thisMonth.wins} ${thisMonth.wins === 1 ? 'Sieg' : 'Siege'}`}>
          Platz {thisMonth.rank} von {thisMonth.size}
        </Row>
      )}
      {outlook && (
        <Row label={`${monthLabel(outlook.month).split(' ')[0]}-Prognose`} detail={!outlook.final && 'Stand heute'}>
          {outlook.change === 'up' && (
            <span role="img" aria-label="Aufstieg in" className="text-[#DE754B]">
              ↑{' '}
            </span>
          )}
          {outlook.change === 'down' && (
            <span role="img" aria-label="Abstieg in">
              ↓{' '}
            </span>
          )}
          Liga {outlook.tier}
        </Row>
      )}
      {stats.total > 0 && (
        <Row label="Siegquote" detail={`${stats.wins} von ${stats.total}`}>
          {stats.winRate}%
        </Row>
      )}
    </dl>
  );
}

/** WhatsApp mit passendem Text, je nachdem ob unser Spiel noch offen ist. */
export function WhatsAppLink({ card: { ourMatch, ourMonth, myLeague }, me, player }) {
  return (
    <a
      href={buildWhatsAppLink(
        player.phone,
        getContextWhatsAppMessage(ourMatch?.status === 'open' ? 'card_match' : 'card_casual', me, player, {
          leagueName: myLeague?.name,
          month: ourMonth,
        }),
      )}
      target="_blank"
      rel="noopener noreferrer"
      className="flex shrink-0 items-center justify-center gap-1.5 h-11 rounded-xl bg-[#DE754B] text-sm font-bold text-[#060708] transition hover:bg-[#E8875F]"
    >
      <WhatsAppIcon className="h-4 w-4" />
      <span>WhatsApp</span>
    </a>
  );
}

/** Liga und Klassierung gut sichtbar unter dem Namen; `quiet` für „Pausiert“ und „Keine Liga“. */
export function Badge({ quiet = false, small = false, children }) {
  return (
    <span
      className={`flex items-center justify-center rounded-lg font-black ${small ? 'h-7 min-w-11 px-2.5 text-sm' : 'h-9 min-w-16 px-3.5 text-base'} ${
        quiet ? 'bg-[#202329] text-[#9CA3AF]' : 'bg-[#2C1912] text-[#F4ECC2] ring-1 ring-[#DE754B]/60'
      }`}
    >
      {children}
    </span>
  );
}

/** Zeile der ruhigen Liste, wie in „Mein Profil“. */
function Row({ label, detail, children }) {
  return (
    <div className="flex h-13 items-center gap-3 px-4 text-sm">
      <dt className="font-bold whitespace-nowrap text-[#8E95A2]">{label}</dt>
      <dd className="ml-auto flex min-w-0 items-baseline gap-2">
        {detail && <span className="text-xs whitespace-nowrap text-[#8E95A2] max-[359px]:hidden">{detail}</span>}
        <strong className="truncate text-[#F3F4F6]">{children}</strong>
      </dd>
    </div>
  );
}

/** Stand aller Duelle, aus Sicht des Betrachters. */
export function duelText({ viewerWins, viewerLosses }, name) {
  if (viewerWins === viewerLosses) return `${viewerWins}:${viewerLosses}`;
  return viewerWins > viewerLosses
    ? `du führst ${viewerWins}:${viewerLosses}`
    : `${name} führt ${viewerLosses}:${viewerWins}`;
}

/** Stand der gemeinsamen Partie, aus Sicht des Betrachters. */
export function ourMatchText(match, viewerId) {
  if (match.score1 === null) return match.status === 'locked' ? 'nicht gespielt' : 'noch offen';
  const [own, other] = match.player1Id === viewerId ? [match.score1, match.score2] : [match.score2, match.score1];
  if (match.forfeitBy) return `Forfait, ${own > other ? 'gewonnen' : 'verloren'}`;
  if (match.status === 'disputed') return `${own}:${other}, ein Admin entscheidet`;
  return `${own}:${other} ${own > other ? 'gewonnen' : 'verloren'}`;
}
