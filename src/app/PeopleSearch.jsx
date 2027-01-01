import { useState } from 'react';
import { levelBand } from '../backend/nextMonthPreview';
import { matchesName } from '../backend/memberSearch';
import { levelFilters, sortByCloseness } from '../backend/peopleOrder';
import { PlayerAvatar } from '../components/PlayerAvatar';
import { SearchField } from './SearchField';
import { shortLevel } from './shortLevel';

/**
 * Suche im Tab „Ligen“ nach jemandem aus diesem Monat. query: null bei geschlossener Suche. found ist die gesuchte
 * Person: der einzige Treffer oder das angetippte Gesicht.
 */
export function usePeopleSearch(season, playersById) {
  const [query, setQuery] = useState(null);
  const [pickedId, setPickedId] = useState(null);
  const people = (season?.leagues ?? []).flatMap((l) => l.playerIds.map((id) => playersById[id])).filter(Boolean);
  const isOpen = query !== null;
  const typed = Boolean(query?.trim());
  const hits = typed ? people.filter((p) => matchesName(p, query)) : people;
  const picked = people.find((p) => p.id === pickedId);
  const change = (text, id = null) => {
    setQuery(text);
    setPickedId(id);
  };
  return {
    query,
    isOpen,
    typed,
    hits,
    found: isOpen ? (picked ?? (typed && hits.length === 1 ? hits[0] : null)) : null,
    type: (text) => change(text),
    pick: (player) => change(player.nickname, player.id),
    toggle: () => change(isOpen ? null : ''),
    close: () => change(null),
  };
}

/** Gesichter mit Name und Klassierung zum Antippen, wer mir am nächsten ist zuerst. withLevels: nach Niveau eingrenzen. */
export function PeoplePicker({ people, me, onPick, withLevels = false }) {
  const [chosen, setChosen] = useState(null);
  // Mich selbst suche ich nicht, ausser ich tippe meinen Namen
  const others = withLevels ? people.filter((p) => p.id !== me.id) : people;
  const filters = withLevels ? levelFilters(others, me) : [];
  const level = filters.some((f) => f.id === chosen) ? chosen : (filters[0]?.id ?? 'all');
  const shown = sortByCloseness(
    others.filter((p) => level === 'all' || levelBand(p.sttClass) === level),
    me,
  );
  return (
    <div className="rounded-3xl border border-[#24272D] bg-[#181A1E] px-3 pt-3.5 pb-4">
      {filters.length > 0 && (
        <div role="group" aria-label="Niveau" className="mb-4 flex gap-1.5 max-[359px]:gap-1">
          {filters.map((f) => (
            <button
              key={f.id}
              type="button"
              aria-pressed={level === f.id}
              onClick={() => setChosen(f.id)}
              className={`h-10 flex-auto rounded-full px-2 text-[13px] font-bold whitespace-nowrap max-[359px]:px-1.5 max-[359px]:text-xs ${
                level === f.id ? 'bg-[#F4ECC2] text-[#060708]' : 'bg-[#252830] text-[#C9CDD3]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      )}
      <div className="grid grid-cols-4 gap-x-2 gap-y-3.5">
        {shown.map((p) => (
          <button key={p.id} type="button" onClick={() => onPick(p)} className="flex min-w-0 flex-col items-center">
            <PlayerAvatar player={p} sizeClass="h-[58px] w-[58px] text-base" />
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

/** Suchfeld und darunter die Gesichter, bis die Person feststeht. Ohne autoFocus: Die Tastatur würde sie verdecken. */
export function PeopleSearch({ search, me }) {
  const { query, typed, hits, found, type, pick } = search;
  return (
    <>
      <SearchField value={query} onChange={type} label="Name suchen" placeholder="Name suchen" />
      {!found && hits.length > 0 && <PeoplePicker people={hits} me={me} onPick={pick} withLevels={!typed} />}
      {typed && hits.length === 0 && (
        <p className="rounded-3xl border border-[#24272D] bg-[#181A1E] p-4 text-sm text-[#C9CDD3]">
          Niemand mit diesem Namen in den Ligen von diesem Monat.
        </p>
      )}
    </>
  );
}
