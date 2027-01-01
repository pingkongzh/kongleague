import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { matchesName } from '../backend/memberSearch';
import { computeStandings, initiallyOpenLeague, promotionCandidateIndex } from '../lib/league';
import { MatchScore } from './MatchScore';
import { nameLink } from './nameLink';
import { shortLevel } from './shortLevel';

const boxClass = 'overflow-hidden rounded-3xl border bg-[#181A1E]';

function Chevron({ open }) {
  return (
    <ChevronDown
      aria-hidden="true"
      className={`h-4 w-4 shrink-0 text-[#DE754B] ${open ? 'rotate-180' : ''}`}
      strokeWidth={2}
    />
  );
}

/** Letzten Monat auf- oder abgestiegen: aus welcher Liga jemand kommt. */
function FromLeague({ tier }) {
  if (!tier) return null;
  return (
    <span className="shrink-0 rounded-md bg-[#2A2E35] px-1.5 py-px text-[10px] leading-3.5 font-semibold text-[#C9CDD3]">
      aus Liga {tier}
    </span>
  );
}

/** Erklärt die farbigen Zeilen, nur was in dieser Liga vorkommt. */
function ColorLegend({ up, down }) {
  if (!up && !down) return null;
  return (
    <p className="flex gap-4 px-3.5 pt-1.5 pb-3 text-[11px] text-[#8E95A2]">
      {up && (
        <span className="flex items-center gap-1.5">
          <i aria-hidden="true" className="h-2.5 w-2.5 rounded-sm bg-[#DE754B]" />
          steigt auf
        </span>
      )}
      {down && (
        <span className="flex items-center gap-1.5">
          <i aria-hidden="true" className="h-2.5 w-2.5 rounded-sm bg-[#8E95A2]" />
          steigt ab
        </span>
      )}
    </p>
  );
}

/**
 * Wer nach heutigem Stand auf- und absteigt, als Position in der Tabelle (-1: niemand). Vor dem ersten Resultat
 * niemand (#20). Aufsteigen kann nur, wer die Pflichtspiele erreicht; solange das noch niemand hat und noch gespielt
 * wird, gilt die beste Person.
 */
export function currentMoves(rows, { hasUpper, hasLower, played, final }) {
  if (played === 0) return { up: -1, down: -1 };
  let up = hasUpper ? promotionCandidateIndex(rows) : -1;
  if (hasUpper && up === -1 && !final) up = 0;
  const last = rows.length - 1;
  const down = hasLower && last > 0 ? (up === last ? last - 1 : last) : -1;
  return { up, down };
}

// Wie auf der Player Card: Orange für Aufstieg, Grau für Abstieg
const UP_ROW = 'bg-[#DE754B]/12 shadow-[inset_3px_0_#DE754B]';
const DOWN_ROW = 'bg-[#8E95A2]/10 shadow-[inset_3px_0_#8E95A2]';

/**
 * Eine Zeile der Tabelle; ein Tipp irgendwo darauf öffnet die Player Card. large: eigene Liga.
 * Farbige Zeile: steigt nach heutigem Stand auf oder ab. isHit: Treffer der Suche, hell umrandet. fromTier: Liga im letzten Monat, falls eine andere.
 */
function StandingRow({ row, rank, possible, isMe, isUp, isDown, fromTier, large, isHit, onSelectMember }) {
  const rankColor = isUp ? 'text-[#DE754B]' : isDown ? 'text-[#C9CDD3]' : 'text-[#6B7280]';
  return (
    <button
      type="button"
      disabled={!row.player}
      onClick={() => onSelectMember(row.player.id)}
      className={`flex w-full items-center gap-2.5 px-3.5 text-left transition ${
        isUp ? UP_ROW : isDown ? DOWN_ROW : 'enabled:hover:bg-[#1D2025]'
      } ${large ? 'h-13 text-base' : 'h-11 text-[13px]'} ${
        isHit ? 'rounded-lg outline-2 -outline-offset-2 outline-[#F4ECC2]' : ''
      }`}
    >
      <span className={`w-6 shrink-0 font-bold tabular-nums ${rankColor}`}>
        {rank}
        {(isUp || isDown) && <span className="sr-only"> {isUp ? 'Aufstieg' : 'Abstieg'}</span>}
      </span>
      <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2">
        <span className="flex max-w-full min-w-0 items-center">
          <span
            className={`truncate font-semibold ${row.player ? nameLink : ''} ${isMe ? 'text-[#F4ECC2]' : 'text-[#F3F4F6]'}`}
          >
            {row.player?.nickname || 'Ehemaliges Mitglied'}
          </span>
          {row.player?.sttClass && (
            <span className="ml-1.5 shrink-0 text-[11px] font-normal text-[#8E95A2]">
              {shortLevel(row.player.sttClass)}
            </span>
          )}
        </span>
        {/* Hell statt orange: Orange heisst in der Tabelle „steigt auf“ */}
        {isMe && (
          <span className="caps-pill shrink-0 rounded-md bg-[#F4ECC2] px-1.5 text-[10px] font-black text-[#060708] [--pill-h:17px]">
            DU
          </span>
        )}
        {/* rutscht unter den Namen, wenn der Platz nicht reicht */}
        <FromLeague tier={fromTier} />
      </span>
      <span className={`w-11 shrink-0 text-right text-[#8E95A2] tabular-nums ${large ? 'text-sm' : 'text-xs'}`}>
        {row.played}/{possible}
      </span>
      <span className="w-11 shrink-0 text-right font-bold text-[#F4ECC2] tabular-nums">{row.points}</span>
    </button>
  );
}

/** Name in einer Partie; öffnet wie überall die Player Card. */
function GameName({ player, muted, onSelectMember }) {
  return (
    <button
      type="button"
      disabled={!player}
      onClick={() => onSelectMember(player.id)}
      className={`min-w-0 truncate py-2.5 text-left ${player ? nameLink : ''} ${muted ? 'text-[#9CA3AF]' : 'font-semibold text-[#E5E7EB]'}`}
    >
      {player?.nickname || 'Ehemaliges Mitglied'}
    </button>
  );
}

function GameRow({ match: m, playersById, large, onSelectMember, children }) {
  return (
    <div className={`flex items-center gap-2.5 ${large ? 'min-h-11 text-sm' : 'min-h-10 text-[13px]'}`}>
      <span className="flex min-w-0 flex-1 items-center gap-1.5">
        <GameName player={playersById[m.player1Id]} muted={m.score1 < m.score2} onSelectMember={onSelectMember} />
        <span className="text-[#6B7280]">–</span>
        <GameName player={playersById[m.player2Id]} muted={m.score2 < m.score1} onSelectMember={onSelectMember} />
      </span>
      {children}
    </div>
  );
}

const gamesTitle = 'text-xs font-semibold text-[#8E95A2]';

/** Offene und gespielte Partien einer Liga, die eigenen offenen zuerst. */
export function LeagueGames({
  open,
  played,
  completed,
  playersById,
  me,
  large,
  canRecord,
  isAdmin,
  onRecord,
  onSelectMember,
}) {
  const isMine = (m) => m.player1Id === me.id || m.player2Id === me.id;
  const sortedOpen = [...open].sort((a, b) => isMine(b) - isMine(a));
  return (
    <div className="space-y-1.5 px-3.5 pb-2.5">
      {open.length > 0 && (
        <div>
          <div className={gamesTitle}>{completed ? 'Nicht gespielt' : 'Offen'}</div>
          {sortedOpen.map((m) => (
            <GameRow key={m.id} match={m} playersById={playersById} large={large} onSelectMember={onSelectMember}>
              {canRecord(m) && (
                <button
                  type="button"
                  onClick={() => onRecord(m)}
                  className="shrink-0 rounded-lg bg-[#252830] px-3 py-2 text-[11px] leading-none font-black text-[#F4ECC2] transition hover:bg-[#2F333C]"
                >
                  Resultat
                </button>
              )}
            </GameRow>
          ))}
        </div>
      )}
      {played.length > 0 && (
        <div>
          <div className={gamesTitle}>Gespielt</div>
          {played.map((m) => (
            <GameRow key={m.id} match={m} playersById={playersById} large={large} onSelectMember={onSelectMember}>
              {isAdmin && canRecord(m) && (
                <button
                  type="button"
                  onClick={() => onRecord(m)}
                  className="shrink-0 py-2.5 text-[11px] text-[#8E95A2] underline underline-offset-2"
                >
                  Ändern
                </button>
              )}
              <span className="shrink-0 font-bold text-[#D1D5DB] tabular-nums">
                <MatchScore match={m} />
              </span>
            </GameRow>
          ))}
        </div>
      )}
    </div>
  );
}

function toggled(set, id) {
  const next = new Set(set);
  if (!next.delete(id)) next.add(id);
  return next;
}

/**
 * Tab „Ligen“: die eigene Liga zuoberst, die anderen darunter und zugeklappt: eine Zeile mit Liga, wer führt
 * und wie viele Partien noch offen sind. Wer in keiner Liga ist, sieht alle der Reihe nach.
 * query: gesuchter Name; dann stehen nur die Ligen mit einem Treffer da, alle offen.
 */
export function StandingsTab({ season, playersById, me, isAdmin, canRecord, onRecord, onSelectMember, query = '' }) {
  const searching = query.trim() !== '';
  const isHit = (id) => matchesName(playersById[id], query);
  const hasHit = (league) => !searching || league.playerIds.some(isHit);
  const leagues = [...season.leagues].sort((a, b) => a.tier - b.tier);
  const home = initiallyOpenLeague(leagues, me.id);
  const isOwn = home.playerIds.includes(me.id);
  const others = leagues.filter((l) => (!isOwn || l.id !== home.id) && hasHit(l));
  const showHome = isOwn && hasHit(home);
  const [openIds, setOpenIds] = useState(() => new Set([home.id]));
  const [gamesIds, setGamesIds] = useState(() => new Set());

  const renderLeague = (league) => {
    const tierIndex = leagues.indexOf(league);
    const rows = computeStandings(league, season.matches, playersById);
    const matches = season.matches.filter((m) => m.leagueId === league.id);
    const played = matches.filter((m) => m.score1 !== null && m.score2 !== null);
    const open = matches.filter((m) => m.score1 === null || m.score2 === null);
    const toggle = () => setOpenIds((prev) => toggled(prev, league.id));

    if (!searching && !openIds.has(league.id)) {
      return (
        <button
          key={league.id}
          type="button"
          aria-expanded={false}
          onClick={toggle}
          className="flex h-11 w-full items-center gap-3 px-3.5 text-left text-[13px] transition hover:bg-[#1D2025]"
        >
          <span className="w-13 shrink-0 font-bold whitespace-nowrap text-[#D1D5DB]">{league.name}</span>
          {/* Vor dem ersten Resultat führt niemand */}
          <span className="min-w-0 flex-1 truncate text-[#9CA3AF]">
            {played.length > 0 && (rows[0].player?.nickname || 'Ehemaliges Mitglied')}
          </span>
          {season.status !== 'completed' && (
            <span className="shrink-0 text-xs text-[#8E95A2]">
              {open.length > 0 ? `${open.length} offen` : 'fertig'}
            </span>
          )}
          <Chevron />
        </button>
      );
    }

    const { up, down } = currentMoves(rows, {
      hasUpper: tierIndex > 0,
      hasLower: tierIndex < leagues.length - 1,
      played: played.length,
      final: season.status !== 'active' || new Date() >= season.deadlines?.resultLock,
    });
    const showGames = gamesIds.has(league.id);
    const large = isOwn && league.id === home.id; // die eigene Liga ist etwas grösser
    return (
      <div key={league.id}>
        <button
          type="button"
          aria-expanded
          disabled={searching}
          onClick={toggle}
          className={`flex w-full items-center justify-between px-3.5 text-left ${large ? 'pt-4 pb-1.5' : 'h-11'}`}
        >
          <span className={`font-bold text-[#F3F4F6] ${large ? 'text-lg' : 'text-[13px]'}`}>
            {league.name}
            {large && <span className="ml-2 text-xs font-bold text-[#DE754B]">Deine Liga</span>}
          </span>
          {!searching && <Chevron open />}
        </button>
        <div
          className={`flex justify-end gap-2.5 px-3.5 text-right text-[#8E95A2] ${large ? 'text-[11px]' : 'text-[10px]'}`}
        >
          <span className="w-11">Spiele</span>
          <span className="w-11">Punkte</span>
        </div>
        <div className="pb-1.5">
          {rows.map((row, i) => (
            <StandingRow
              key={row.playerId}
              row={row}
              rank={i + 1}
              possible={rows.length - 1}
              isMe={row.playerId === me.id}
              isUp={i === up}
              isDown={i === down}
              fromTier={season.moves?.[row.playerId]}
              large={large}
              isHit={isHit(row.playerId)}
              onSelectMember={onSelectMember}
            />
          ))}
        </div>
        {large && <ColorLegend up={up !== -1} down={down !== -1} />}
        <button
          type="button"
          aria-expanded={showGames}
          onClick={() => setGamesIds((prev) => toggled(prev, league.id))}
          className={`flex w-full items-center justify-between border-t border-[#22252B] px-3.5 text-[#8E95A2] ${
            large ? 'h-12 text-[13px]' : 'h-10 text-[11px]'
          }`}
        >
          <span>
            Partien: {open.length} offen · {played.length} gespielt
          </span>
          <Chevron open={showGames} />
        </button>
        {showGames && (
          <LeagueGames
            open={open}
            played={played}
            completed={season.status === 'completed'}
            playersById={playersById}
            me={me}
            large={large}
            canRecord={canRecord}
            isAdmin={isAdmin}
            onRecord={onRecord}
            onSelectMember={onSelectMember}
          />
        )}
      </div>
    );
  };

  if (searching && !showHome && others.length === 0) {
    return (
      <p className={`${boxClass} border-[#24272D] p-4 text-sm text-[#C9CDD3]`}>
        Niemand mit diesem Namen in den Ligen von diesem Monat.
      </p>
    );
  }

  return (
    <div className="space-y-2">
      {showHome && <div className={`${boxClass} border-[#DE754B]/70`}>{renderLeague(home)}</div>}
      {!searching && leagues.length > 1 && (
        <div className={`px-0.5 pb-1 text-xs text-[#8E95A2] ${isOwn ? 'pt-3' : 'pt-1'}`}>
          {isOwn ? 'Andere Ligen' : `${leagues.length} Ligen`}
        </div>
      )}
      {others.length > 0 && (
        <div className={`${boxClass} border-[#24272D] divide-y divide-[#22252B]`}>{others.map(renderLeague)}</div>
      )}
    </div>
  );
}
