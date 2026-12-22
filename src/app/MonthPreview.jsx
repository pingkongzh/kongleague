import { PlayerAvatar } from '../components/PlayerAvatar';
import { LEVEL_BANDS } from '../backend/nextMonthPreview';

function Person({ player, onSelect }) {
  return (
    <button
      type="button"
      onClick={() => onSelect?.(player.id)}
      className="flex min-w-0 items-center gap-1.5 text-left text-[13px] font-bold text-[#F3F4F6]"
    >
      <PlayerAvatar player={player} sizeClass="h-7 w-7 text-[11px]" />
      <span className="truncate">{player.nickname}</span>
      {player.sttClass && (
        <span className="shrink-0 rounded bg-[#131417] px-1.5 py-0.5 text-[9px] font-semibold text-[#9CA3AF]">
          {player.sttClass}
        </span>
      )}
    </button>
  );
}

function People({ players, onSelect }) {
  return (
    <div className="flex flex-wrap gap-x-3 gap-y-2">
      {players.map((p) => (
        <Person key={p.id} player={p} onSelect={onSelect} />
      ))}
    </div>
  );
}

/** „Wer spielt im …?“ – Angemeldete nach Niveau, das eigene Niveau zuerst und hervorgehoben, am Schluss die Pausierten. */
export function MonthPreview({ preview, nextMonth, onSelectMember }) {
  const myBandLabel = LEVEL_BANDS.find((b) => b.id === preview.myBand)?.label;
  return (
    <section className="space-y-3 rounded-2xl border border-[#24272D] bg-[#181A1E] p-4">
      <div className="text-xs font-black tracking-wide text-[#DE754B] uppercase">Wer spielt im {nextMonth}?</div>
      <div className="flex items-baseline gap-2">
        <span className="text-3xl leading-none font-black text-[#F4ECC2]">{preview.total}</span>
        <span className="text-sm font-bold text-[#8E95A2]">
          {preview.total === 1 ? 'Spieler ist dabei' : 'Spieler sind dabei'}
        </span>
      </div>

      <div className="space-y-2 rounded-xl border border-[#DE754B]/45 bg-[#291711] p-3">
        <div className="flex justify-between text-[11px] font-extrabold tracking-wide text-[#F4ECC2] uppercase">
          <span>Auf deinem Niveau ({myBandLabel})</span>
          <span>{preview.sameLevel.length}</span>
        </div>
        {preview.sameLevel.length > 0 ? (
          <People players={preview.sameLevel} onSelect={onSelectMember} />
        ) : (
          <p className="text-xs text-[#C9CDD3]">Noch niemand. Vielleicht bist du der Erste?</p>
        )}
      </div>

      {preview.others.map(({ band, players }) => (
        <div key={band.id} className="space-y-2">
          <div className="flex justify-between text-[11px] font-extrabold tracking-wide text-[#9CA3AF] uppercase">
            <span>{band.label}</span>
            <span>{players.length}</span>
          </div>
          <People players={players} onSelect={onSelectMember} />
        </div>
      ))}

      {preview.paused.length > 0 && (
        <div className="space-y-2 border-t border-[#24272D] pt-3">
          <div className="flex justify-between text-[11px] font-extrabold tracking-wide text-[#BFD7F2] uppercase">
            <span>Pausiert</span>
            <span>{preview.paused.length}</span>
          </div>
          <People players={preview.paused} onSelect={onSelectMember} />
        </div>
      )}
    </section>
  );
}

/**
 * Anmeldestatus für den nächsten Monat, wie ihn „Meine Spiele“ zeigt.
 * phase: Phase des laufenden Monats (siehe rules/deadlines), ohne laufenden Monat 'open'.
 */
export function registrationStatus({ status, phase }) {
  if (status === 'excluded') return null;
  const frozen = phase === 'rosterFrozen' || phase === 'resultsLocked';
  const registered = status === 'active';
  return {
    registered,
    action: frozen ? null : registered ? 'Ändern' : 'Anmelden',
    note: frozen ? 'Kader steht fest' : null,
  };
}

/** Zeile ganz oben in „Meine Spiele“: angemeldet oder nicht, mit Link zum Monats-Tab. */
export function RegistrationStatus({ me, phase, nextMonth, onOpen }) {
  const st = registrationStatus({ status: me.status, phase });
  if (!st) return null;
  return (
    <div className="flex items-center gap-2.5 rounded-xl border border-[#24272D] bg-[#14161A] px-3 py-2.5 text-[13px] text-[#C9CDD3]">
      {st.registered ? (
        <span
          aria-hidden="true"
          className="flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full bg-[#DE754B] text-xs font-black text-[#060708]"
        >
          ✓
        </span>
      ) : (
        <span aria-hidden="true" className="h-[22px] w-[22px] shrink-0 rounded-full ring-2 ring-[#4B5060] ring-inset" />
      )}
      <span className="min-w-0 flex-1">
        {nextMonth}: <b className="text-[#F3F4F6]">{st.registered ? 'angemeldet' : 'nicht angemeldet'}</b>
      </span>
      {st.action ? (
        <button
          type="button"
          onClick={onOpen}
          className="shrink-0 text-xs font-extrabold whitespace-nowrap text-[#DE754B] underline underline-offset-[3px]"
        >
          {st.action}
        </button>
      ) : (
        <span className="shrink-0 text-xs whitespace-nowrap text-[#8E95A2]">{st.note}</span>
      )}
    </div>
  );
}

/** Vorschau in „Meine Spiele“: wer im nächsten Monat dabei ist, führt zur ganzen Liste im Monats-Tab. */
export function MonthPreviewTeaser({ preview, nextMonth, onOpen }) {
  const faces = [...preview.sameLevel, ...preview.others.flatMap((g) => g.players)].slice(0, 3);
  return (
    <button
      type="button"
      onClick={onOpen}
      className="flex w-full items-center gap-3 rounded-xl border border-[#24272D] bg-[#14161A] px-3 py-2.5 text-left text-xs text-[#C9CDD3]"
    >
      {faces.length > 0 && (
        <span className="flex shrink-0 -space-x-2">
          {faces.map((p) => (
            <span key={p.id} className="rounded-full ring-2 ring-[#14161A]">
              <PlayerAvatar player={p} sizeClass="h-7 w-7 text-[11px]" />
            </span>
          ))}
        </span>
      )}
      <span className="min-w-0 flex-1">
        <b className="text-[#F4ECC2]">
          {preview.total} {preview.total === 1 ? 'Spieler ist' : 'Spieler sind'}
        </b>{' '}
        im {nextMonth} dabei, <b className="text-[#F4ECC2]">{preview.sameLevel.length}</b> auf deinem Niveau.
      </span>
      <span className="shrink-0 font-extrabold whitespace-nowrap text-[#DE754B]">Ansehen →</span>
    </button>
  );
}
