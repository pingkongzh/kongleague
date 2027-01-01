import { useState } from 'react';
import { Search } from 'lucide-react';
import { LEVEL_BANDS, levelBand } from '../backend/nextMonthPreview';
import { matchesName } from '../backend/memberSearch';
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
    open: () => change(''),
    toggle: () => change(isOpen ? null : ''),
    close: () => change(null),
  };
}

/** Gesichter mit Name und Klassierung zum Antippen, zuerst die mit Foto. withLevels: nach Niveau eingrenzen. */
export function PeoplePicker({ people, onPick, withLevels = false }) {
  const [band, setBand] = useState(null);
  const bands = LEVEL_BANDS.filter((b) => people.some((p) => levelBand(p.sttClass) === b.id));
  const showLevels = withLevels && bands.length > 1;
  const shown = people
    .filter((p) => !showLevels || !band || levelBand(p.sttClass) === band)
    .sort(
      (a, b) => Boolean(b.avatarUrl) - Boolean(a.avatarUrl) || (a.nickname || '').localeCompare(b.nickname || '', 'de'),
    );
  return (
    <div className="rounded-3xl border border-[#24272D] bg-[#181A1E] px-3 pt-3.5 pb-4">
      {showLevels && (
        <div role="group" aria-label="Klassierung" className="mb-4 flex gap-1.5">
          {[{ id: null, label: 'Alle' }, ...bands].map((b) => (
            <button
              key={b.label}
              type="button"
              aria-pressed={band === b.id}
              onClick={() => setBand(b.id)}
              className={`h-10 min-w-0 flex-1 rounded-full text-[13px] font-bold ${
                band === b.id ? 'bg-[#F4ECC2] text-[#060708]' : 'bg-[#252830] text-[#C9CDD3]'
              }`}
            >
              {b.label}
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
    </div>
  );
}

/** So viele Gesichter füllen das Banner auch auf schmalen Handys. */
const BANNER_FACES = 6;

/** In „Meine Spiele“: Banner zur Suche, mit Gesichtern aus den anderen Ligen, zuerst die mit Foto. */
export function FindPeopleBanner({ season, playersById, me, onOpen }) {
  const others = season.leagues
    .filter((l) => !l.playerIds.includes(me.id))
    .flatMap((l) => l.playerIds.map((id) => playersById[id]))
    .filter(Boolean)
    .sort((a, b) => Boolean(b.avatarUrl) - Boolean(a.avatarUrl));
  if (others.length === 0) return null;
  return (
    <button
      type="button"
      onClick={onOpen}
      className="block w-full rounded-3xl border border-[#24272D] bg-[#181A1E] p-4 text-left transition hover:bg-[#1D2025]"
    >
      <span className="flex items-center justify-between">
        <span className="text-xl font-black text-[#F4ECC2]">Leute finden</span>
        <Search aria-hidden="true" className="h-6 w-6 shrink-0 text-[#DE754B]" strokeWidth={2.5} />
      </span>
      <span aria-hidden="true" className="mt-3.5 flex justify-between gap-2">
        {others.slice(0, BANNER_FACES).map((p) => (
          <PlayerAvatar key={p.id} player={p} sizeClass="aspect-square w-[14%] max-w-14 text-base" />
        ))}
      </span>
    </button>
  );
}

/** Suchfeld und darunter die Gesichter, bis die Person feststeht. Ohne autoFocus: Die Tastatur würde sie verdecken. */
export function PeopleSearch({ search }) {
  const { query, typed, hits, found, type, pick } = search;
  return (
    <>
      <SearchField value={query} onChange={type} label="Name suchen" placeholder="Name suchen" />
      {!found && hits.length > 0 && <PeoplePicker people={hits} onPick={pick} withLevels={!typed} />}
      {typed && hits.length === 0 && (
        <p className="rounded-3xl border border-[#24272D] bg-[#181A1E] p-4 text-sm text-[#C9CDD3]">
          Niemand mit diesem Namen in den Ligen von diesem Monat.
        </p>
      )}
    </>
  );
}
