import { useState } from 'react';
import { matchesName } from '../backend/memberSearch';
import { fitsLevel, levelFilters, myLeague, outsideTag, sortByCloseness } from '../backend/peopleOrder';
import { PlayerAvatar } from '../components/PlayerAvatar';
import { LevelFilter } from './LevelFilter';
import { SearchField } from './SearchField';
import { shortLevel } from './shortLevel';

/**
 * Suche im Tab „Ligen“ nach jemandem aus diesem Monat. outside: wer in keiner Liga ist (withoutLeague),
 * erscheint auch, mit Tag. query: null bei geschlossener Suche. found ist die gesuchte
 * Person: der einzige Treffer oder das angetippte Gesicht.
 */
export function usePeopleSearch(season, playersById, outside = []) {
  const [query, setQuery] = useState(null);
  const [pickedId, setPickedId] = useState(null);
  const inLeague = (season?.leagues ?? []).flatMap((l) => l.playerIds.map((id) => playersById[id])).filter(Boolean);
  const people = [...inLeague, ...outside];
  const isOpen = query !== null;
  const typed = Boolean(query?.trim());
  const hits = typed ? people.filter((p) => matchesName(p, query)) : people;
  const picked = people.find((p) => p.id === pickedId);
  const change = (text, id = null) => {
    setQuery(text);
    setPickedId(id);
  };
  const found = isOpen ? (picked ?? (typed && hits.length === 1 ? hits[0] : null)) : null;
  return {
    query,
    isOpen,
    typed,
    hits,
    leagueOf: (me) => myLeague(season, me),
    found,
    foundInLeague: inLeague.includes(found) ? found : null,
    outsideIds: new Set(outside.map((p) => p.id)),
    type: (text) => change(text),
    pick: (player) => change(player.nickname, player.id),
    toggle: () => change(isOpen ? null : ''),
    close: () => change(null),
  };
}

/** Kleiner Tag unten am Foto: „Neu“ orange, sonst grau. */
function Tag({ children }) {
  return (
    <span className="absolute inset-x-0 -bottom-1 text-center text-[10px] leading-none">
      <span
        className={`caps-pill rounded-full px-1.5 font-black text-[#060708] ring-2 ring-[#181A1E] [--pill-h:16px] ${
          children === 'Neu' ? 'bg-[#DE754B]' : 'bg-[#9CA3AF]'
        }`}
      >
        {children}
      </span>
      <span className="sr-only"> </span>
    </span>
  );
}

/** Gesichter mit Name und Klassierung zum Antippen, wer mir am nächsten ist zuerst. withLevels: nach Niveau eingrenzen, league: siehe myLeague, tagOf: siehe outsideTag. */
export function PeoplePicker({ people, me, league = null, onPick, withLevels = false, tagOf = () => null }) {
  const [chosen, setChosen] = useState(null);
  // Mich selbst suche ich nicht, ausser ich tippe meinen Namen
  const others = withLevels ? people.filter((p) => p.id !== me.id) : people;
  const filters = withLevels ? levelFilters(others, me, league) : [];
  const level = filters.some((f) => f.id === chosen) ? chosen : (filters[0]?.id ?? 'all');
  const shown = sortByCloseness(
    others.filter((p) => fitsLevel(p, level, me, league)),
    me,
    tagOf,
  );
  return (
    <div className="rounded-3xl border border-[#24272D] bg-[#181A1E] px-3 pt-3.5 pb-4">
      {filters.length > 0 && <LevelFilter filters={filters} level={level} onChange={setChosen} className="mb-4" />}
      <div className="grid grid-cols-4 gap-x-2 gap-y-3.5">
        {shown.map((p) => (
          <button key={p.id} type="button" onClick={() => onPick(p)} className="flex min-w-0 flex-col items-center">
            <span className="relative">
              <PlayerAvatar player={p} sizeClass="h-[58px] w-[58px] text-base" />
              {tagOf(p) && <Tag>{tagOf(p)}</Tag>}
            </span>
            <span className="mt-1.5 max-w-full truncate text-xs leading-tight font-bold text-[#F3F4F6]">
              {p.nickname}
            </span>
            {p.sttClass && (
              <span className="text-[11px] leading-tight font-semibold text-[#9CA3AF]">{shortLevel(p.sttClass)}</span>
            )}
          </button>
        ))}
      </div>
      {level !== 'all' && (
        <button
          type="button"
          onClick={() => setChosen('all')}
          className="-mb-3 mt-2 h-11 w-full text-[13px] font-bold text-[#DE754B]"
        >
          Alle {others.length} Leute zeigen
        </button>
      )}
    </div>
  );
}

/** Gefundene Person ohne Liga in diesem Monat: führt zur Player Card. */
function OutsideCard({ player, nextMonth, onSelectMember }) {
  return (
    <button
      type="button"
      onClick={() => onSelectMember(player.id)}
      className="flex w-full items-center gap-3 rounded-3xl border border-[#24272D] bg-[#181A1E] p-3.5 text-left transition hover:bg-[#1D2025]"
    >
      <PlayerAvatar player={player} sizeClass="h-12 w-12 text-base" />
      <span className="min-w-0 flex-1">
        <span className="block truncate font-bold text-[#F3F4F6]">
          {player.nickname}{' '}
          {player.sttClass && (
            <span className="text-xs font-semibold text-[#9CA3AF]">{shortLevel(player.sttClass)}</span>
          )}
        </span>
        <span className="text-sm font-semibold text-[#DE754B]">
          {/* „Gesperrt“ sehen nur die Person selbst und Admins, darum derselbe Hinweis wie bei Pausierten */}
          {player.status === 'active' ? `Resultate erst ab ${nextMonth}` : 'Diesen Monat in keiner Liga'}
        </span>
      </span>
      <span aria-hidden="true" className="text-sm font-bold text-[#DE754B]">
        →
      </span>
    </button>
  );
}

/** Suchfeld und darunter die Gesichter, bis die Person feststeht. Ohne autoFocus: Die Tastatur würde sie verdecken. */
export function PeopleSearch({ search, me, nextMonth, newMemberIds = new Set(), onSelectMember }) {
  const { query, typed, hits, found, type, pick, leagueOf, outsideIds } = search;
  return (
    <>
      <SearchField value={query} onChange={type} label="Name suchen" placeholder="Name suchen" />
      {!found && hits.length > 0 && (
        <PeoplePicker
          people={hits}
          me={me}
          league={leagueOf(me)}
          onPick={pick}
          withLevels={!typed}
          tagOf={(p) => outsideTag(p, outsideIds, newMemberIds)}
        />
      )}
      {found && outsideIds.has(found.id) && (
        <OutsideCard player={found} nextMonth={nextMonth} onSelectMember={onSelectMember} />
      )}
      {typed && hits.length === 0 && (
        <p className="rounded-3xl border border-[#24272D] bg-[#181A1E] p-4 text-sm text-[#C9CDD3]">
          Niemand mit diesem Namen gefunden.
        </p>
      )}
    </>
  );
}
