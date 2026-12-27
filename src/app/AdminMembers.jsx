import { useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { MEMBER_SORTS, formatDay, lastOnlineText, sortMembers } from '../backend/memberActivity';
import { matchesMember } from '../backend/memberSearch';
import { MEMBER_STATUS, memberStatus } from '../backend/memberStatus';
import { PlayerAvatar } from '../components/PlayerAvatar';
import { formatPhone } from '../lib/phone';
import { MemberSheet } from './MemberSheet';
import { Card, TextInput } from './ui';

function SearchField({ value, onChange }) {
  return (
    <div className="relative">
      <TextInput
        type="text"
        inputMode="search"
        enterKeyHint="search"
        autoComplete="off"
        autoCorrect="off"
        aria-label="Mitglied suchen"
        placeholder="Name oder Nummer suchen"
        className="pr-11"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Suche löschen"
          className="absolute inset-y-0 right-0 w-11 text-lg font-black text-[#8E95A2] hover:text-[#F4ECC2]"
        >
          ×
        </button>
      )}
    </div>
  );
}

/** Nochmals tippen dreht die Reihenfolge um (ausser beim Namen). */
function SortBar({ sorts, sort, onSort }) {
  return (
    <div className="flex items-center gap-1 border-b border-[#24272D] py-1.5 text-xs text-[#8E95A2]">
      <span className="mr-1">Sortieren</span>
      {sorts.map(({ key, label }) => {
        const selected = sort.key === key;
        return (
          <button
            key={key}
            type="button"
            aria-pressed={selected}
            onClick={() => onSort({ key, reversed: key !== 'name' && selected && !sort.reversed })}
            className={`px-2 py-2 font-bold transition ${selected ? 'text-[#DE754B]' : 'text-[#9CA3AF] hover:text-[#F4ECC2]'}`}
          >
            {label}
            {selected && key !== 'name' && (
              <span aria-label={sort.reversed ? 'Älteste zuerst' : 'Neueste zuerst'}>
                {sort.reversed ? ' ↑' : ' ↓'}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

function MemberRow({ player, status, showStatus, detail, onOpen }) {
  return (
    <li>
      <button type="button" onClick={onOpen} className="flex w-full items-center gap-3 py-3 text-left">
        <PlayerAvatar player={player} sizeClass="h-10 w-10 text-sm" />
        <span className="min-w-0 flex-1">
          <span className="flex items-baseline gap-2">
            <span className="truncate text-[15px] font-bold text-[#F3F4F6]">{player.nickname}</span>
            {player.role === 'admin' && <span className="text-xs font-bold text-[#DE754B]">Admin</span>}
          </span>
          <span className="block truncate text-xs text-[#8E95A2]">
            {player.sttClass} · {detail}
          </span>
        </span>
        {showStatus && (
          <span
            className={`shrink-0 text-xs font-bold ${
              ['gesperrt', 'ausgeschlossen'].includes(status) ? 'text-[#DE754B]' : 'text-[#9CA3AF]'
            }`}
          >
            {MEMBER_STATUS[status].label}
          </span>
        )}
        <ChevronRight aria-hidden="true" className="h-4 w-4 shrink-0 text-[#DE754B]" strokeWidth={2.5} />
      </button>
    </li>
  );
}

/** Alle Mitglieder: suchen, filtern, sortieren; antippen öffnet das Fenster zum Bearbeiten. */
export function AdminMembers({ me, players, activeMemberIds, newMemberIds, lastOnline, onChanged, onSelectMember }) {
  const [filter, setFilter] = useState('alle');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState({ key: 'name', reversed: false });
  const [openId, setOpenId] = useState(null);

  const sorts = MEMBER_SORTS.filter((o) => lastOnline || o.key !== 'online');
  const statusById = Object.fromEntries(players.map((p) => [p.id, memberStatus(p, activeMemberIds, newMemberIds)]));
  // Die Zahlen an den Status-Knöpfen zählen nur die Treffer der Suche
  const found = players.filter((p) => matchesMember(p, query));
  const countOf = (status) => found.filter((p) => statusById[p.id] === status).length;
  // Status, die gerade niemand hat, bleiben weg
  const inUse = Object.keys(MEMBER_STATUS).filter((s) => s === filter || players.some((p) => statusById[p.id] === s));
  const visible = sortMembers(
    filter === 'alle' ? found : found.filter((p) => statusById[p.id] === filter),
    sort,
    lastOnline || {},
  );
  const onlineOf = (p) => (lastOnline ? (lastOnline[p.id] ?? null) : undefined);
  const byNumber = /^[\d\s+()/.-]+$/.test(query.trim());
  const detail = (p) => {
    if (byNumber) return formatPhone(p.phone);
    if (!lastOnline || sort.key === 'registered') return `Registriert ${formatDay(p.createdAt)}`;
    return `Online ${lastOnlineText(onlineOf(p))}`;
  };
  // Der Normalfall steht nur im Filter: „Dabei“, und vor dem ersten Monat „Neu“
  const usual = activeMemberIds.size > 0 ? 'dabei' : 'neu';
  const opened = players.find((p) => p.id === openId);

  return (
    <Card>
      <SearchField value={query} onChange={setQuery} />
      <div className="-mx-4 mt-3 flex gap-1.5 overflow-x-auto px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {['alle', ...inUse].map((f) => (
          <button
            key={f}
            type="button"
            aria-pressed={filter === f}
            onClick={() => setFilter(f)}
            className={`shrink-0 rounded-full px-3 py-2 text-xs font-bold transition ${
              filter === f ? 'bg-[#DE754B] text-[#060708]' : 'bg-[#0C0D10] text-[#9CA3AF] hover:text-[#F4ECC2]'
            }`}
          >
            {f === 'alle' ? 'Alle' : MEMBER_STATUS[f].label} {f === 'alle' ? found.length : countOf(f)}
          </button>
        ))}
      </div>
      <SortBar sorts={sorts} sort={sort} onSort={setSort} />
      {visible.length === 0 && (
        <p className="mt-3 text-xs text-[#8E95A2]">
          {query.trim() ? 'Niemand gefunden.' : 'Niemand mit diesem Status.'}
          {found.length > 0 && query.trim() && ' Mit anderem Status gibt es Treffer.'}
        </p>
      )}
      <ul className="divide-y divide-[#24272D]">
        {visible.map((p) => (
          <MemberRow
            key={p.id}
            player={p}
            status={statusById[p.id]}
            showStatus={statusById[p.id] !== usual}
            detail={detail(p)}
            onOpen={() => setOpenId(p.id)}
          />
        ))}
      </ul>
      {opened && (
        <MemberSheet
          key={opened.id}
          player={opened}
          status={statusById[opened.id]}
          lastOnline={onlineOf(opened)}
          isMe={opened.id === me.id}
          onClose={() => setOpenId(null)}
          onChanged={onChanged}
          onSelectMember={onSelectMember}
        />
      )}
    </Card>
  );
}
