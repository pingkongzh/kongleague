import { useState } from 'react';
import { matchesName } from '../backend/memberSearch';
import { fitsLevel, levelFilters, myLeague, outsideTag, sortByLevel } from '../backend/peopleOrder';
import { PlayerAvatar } from '../components/PlayerAvatar';
import { WhatsAppIcon } from '../components/WhatsApp';
import { buildWhatsAppLink, getContextWhatsAppMessage } from '../lib/whatsapp';
import { LevelFilter } from './LevelFilter';
import { nameLink } from './nameLink';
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
    season,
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

/** Gesichter mit Name und Klassierung zum Antippen, Reihenfolge siehe sortByLevel. withLevels: nach Niveau eingrenzen, league: siehe myLeague, tagOf: siehe outsideTag. */
export function PeoplePicker({ people, me, league = null, onPick, onFilter, withLevels = false, tagOf = () => null }) {
  const [chosen, setLevel] = useState('all');
  const level = withLevels ? chosen : 'all'; // ein getippter Name gilt für alle Niveaus
  const choose = (id) => {
    setLevel(id);
    onFilter?.();
  };
  // Mich selbst suche ich nicht, ausser ich tippe meinen Namen
  const others = withLevels ? people.filter((p) => p.id !== me.id) : people;
  // Die eigene Liga steht schon offen im Tab, darum hier kein Filter dafür
  const filters = withLevels ? levelFilters(others, me, league).filter((f) => f.id !== 'league') : [];
  const shown = sortByLevel(
    others.filter((p) => fitsLevel(p, level, me, league)),
    me,
  );
  return (
    // Mindestens bildschirmhoch: So springt beim Eingrenzen nichts, auch wenn nur noch wenige Gesichter da sind
    <div className="min-h-[calc(100dvh-136px)]">
      {/* Bleibt unter dem Suchfeld stehen. Der dunkle Grund verdeckt die Gesichter neben den runden Ecken. */}
      {filters.length > 0 && (
        <div className="sticky top-[136px] z-[11] bg-[#060708]">
          <div className="rounded-t-3xl border border-b-0 border-[#24272D] bg-[#181A1E] px-3 pt-3.5 pb-3">
            <LevelFilter filters={filters} level={level} onChange={choose} />
          </div>
        </div>
      )}
      <div
        className={`border-[#24272D] bg-[#181A1E] px-3 pb-4 ${filters.length > 0 ? 'rounded-b-3xl border-x border-b pt-1' : 'rounded-3xl border pt-3.5'}`}
      >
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
            onClick={() => choose('all')}
            className="-mb-3 mt-2 h-11 w-full text-[13px] font-bold text-[#DE754B]"
          >
            Alle {others.length} Leute zeigen
          </button>
        )}
      </div>
    </div>
  );
}

/** Hinweis für Leute ohne Liga. „Gesperrt“ sehen nur die Person selbst und Admins, darum derselbe wie bei Pausierten. */
const outsideNote = (player, nextMonth) =>
  player.status === 'active' ? `Resultate erst ab ${nextMonth}` : 'Diesen Monat in keiner Liga';

const PREVIEW_BUTTON = 'flex h-11 min-w-0 items-center justify-center gap-1.5 rounded-xl text-sm font-bold transition';

/**
 * Vorschau auf die Player Card der gesuchten Person. Name und „Player Card“ öffnen sie ganz. place: Liga oder Tag.
 * whatsApp: Link wie auf der Card, null bei mir selbst.
 */
function CardPreview({ player, place, note, whatsApp, onSelectMember }) {
  const open = () => onSelectMember(player.id);
  return (
    <section className="space-y-3.5 rounded-3xl border border-[#24272D] bg-[#181A1E] p-3.5">
      <button type="button" onClick={open} className="flex w-full items-center gap-3 text-left">
        <PlayerAvatar player={player} sizeClass="h-12 w-12 text-base" />
        <span className="min-w-0 flex-1">
          <span className="flex items-baseline gap-1.5">
            <span className={`truncate font-bold text-[#F3F4F6] ${nameLink}`}>{player.nickname}</span>{' '}
            {player.sttClass && (
              <span className="shrink-0 text-xs font-semibold text-[#9CA3AF]">{shortLevel(player.sttClass)}</span>
            )}
          </span>
          <span className="block text-[13px] leading-[19px] text-[#C9CDD3]">
            <span className="font-bold text-[#DE754B]">{place}</span>
            {note && ` ${note}`}
          </span>
        </span>
      </button>
      <div className={`grid gap-2 ${whatsApp ? 'grid-cols-2' : ''}`}>
        <button
          type="button"
          onClick={open}
          className={`${PREVIEW_BUTTON} border border-[#3A3F49] text-[#F4ECC2] hover:bg-[#1D2025]`}
        >
          Player Card
        </button>
        {whatsApp && (
          <a
            href={whatsApp}
            target="_blank"
            rel="noopener noreferrer"
            className={`${PREVIEW_BUTTON} bg-[#DE754B] text-[#060708] hover:bg-[#E8875F]`}
          >
            <WhatsAppIcon className="h-4 w-4" />
            <span>WhatsApp</span>
          </a>
        )}
      </div>
    </section>
  );
}

/** Derselbe Link wie auf der Player Card: mit Text zu unserem Spiel, solange es offen ist. */
export function cardWhatsApp(season, me, player) {
  const open = season?.matches.some(
    (m) =>
      m.status === 'open' &&
      [m.player1Id, m.player2Id].includes(me.id) &&
      [m.player1Id, m.player2Id].includes(player.id),
  );
  return buildWhatsAppLink(
    player.phone,
    getContextWhatsAppMessage(open ? 'card_match' : 'card_casual', me, player, {
      leagueName: myLeague(season, me)?.name,
      month: season?.label.split(' ')[0],
    }),
  );
}

/** Unter dem Suchfeld (SearchRow): die Gesichter, bis die Person feststeht, dann die Vorschau auf ihre Player Card. */
export function PeopleSearch({ search, me, nextMonth, newMemberIds = new Set(), onFilter, onSelectMember }) {
  const { typed, hits, found, pick, leagueOf, outsideIds, season } = search;
  const tagOf = (p) => outsideTag(p, outsideIds, newMemberIds);
  return (
    <>
      {!found && hits.length > 0 && (
        <PeoplePicker
          people={hits}
          me={me}
          league={leagueOf(me)}
          onPick={pick}
          onFilter={onFilter}
          withLevels={!typed}
          tagOf={tagOf}
        />
      )}
      {found && (
        <CardPreview
          player={found}
          place={tagOf(found) ?? leagueOf(found)?.name}
          note={outsideIds.has(found.id) ? outsideNote(found, nextMonth) : null}
          whatsApp={found.id === me.id ? null : cardWhatsApp(season, me, found)}
          onSelectMember={onSelectMember}
        />
      )}
      {typed && hits.length === 0 && (
        <p className="rounded-3xl border border-[#24272D] bg-[#181A1E] p-4 text-sm text-[#C9CDD3]">
          Niemand mit diesem Namen gefunden.
        </p>
      )}
    </>
  );
}
