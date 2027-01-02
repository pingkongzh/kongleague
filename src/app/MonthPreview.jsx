import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { PlayerAvatar } from '../components/PlayerAvatar';
import { InviteRow } from './InviteRow';
import { LEVEL_BANDS } from '../backend/nextMonthPreview';
import { shortLevel } from './shortLevel';

const lastDay = new Intl.DateTimeFormat('de-CH', { timeZone: 'Europe/Zurich', day: 'numeric', month: 'long' });
const monthOnly = new Intl.DateTimeFormat('de-CH', { timeZone: 'Europe/Zurich', month: 'long' });

/** Tag und Monat, z. B. „20. Januar“ */
export const formatDay = (date) => lastDay.format(date);

/** Letzter Tag und Uhrzeit, z. B. „31. Januar, 22:00“ */
export const formatLock = (resultLock) => `${lastDay.format(resultLock)}, 22:00`;

/** Für alle, die noch nicht angemeldet sind: wie viele im nächsten Monat mitspielen, in einer Zeile. */
function countText({ total, sameLevel }) {
  if (total === 0) return 'Noch niemand dabei';
  return `${total} ${total === 1 ? 'Person' : 'Leute'} dabei, ${sameLevel || 'niemand'} auf deinem Niveau`;
}

/** Oranger Ring mit einer Zahl oder einem Zeichen. */
function OpenBadge({ children }) {
  return (
    <span
      aria-hidden="true"
      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 border-[#DE754B] text-sm font-black text-[#DE754B]"
    >
      {children}
    </span>
  );
}

/** Zeile mit rundem Symbol, einer fetten und einer grauen Zeile. */
function InfoRow({ icon, title, detail, className = '' }) {
  return (
    <div className={`flex items-center gap-3 py-4 ${className}`}>
      <OpenBadge>{icon}</OpenBadge>
      <span className="min-w-0 flex-1">
        <b className="block text-base text-[#F3F4F6]">{title}</b>
        <span className="mt-0.5 block text-[13px] text-[#9CA3AF]">{detail}</span>
      </span>
    </div>
  );
}

/** Pause-Symbol im grauen Kreis. */
function PauseBadge() {
  return (
    <span
      aria-hidden="true"
      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#2B2F37] text-[#C9CDD3]"
    >
      <svg width="10" height="12" viewBox="0 0 10 12">
        <path d="M2 0v12M8 0v12" stroke="currentColor" strokeWidth="2.5" />
      </svg>
    </span>
  );
}

/** Gedämpfte Gesichter der Pausierten. */
const MUTED = 'brightness-80 grayscale-[85%]';

/** So viele Gesichter zeigt ein offenes Niveau zuerst (zwei Reihen), der Rest kommt auf Wunsch dazu. */
const FIRST_FACES = 8;

/** Gesicht mit Name und Klassierung; ich selbst heisse „Du“ und habe einen orangen Ring. muted: gedämpft, für Pausierte. */
function Face({ player, isMe, large = false, muted = false, onSelect }) {
  return (
    <button type="button" onClick={() => onSelect?.(player.id)} className="flex min-w-0 flex-col items-center">
      <span
        className={`rounded-full ${isMe ? `ring-2 ring-[#DE754B] ring-offset-2 ${muted ? 'ring-offset-[#060708]' : 'ring-offset-[#181A1E]'}` : ''}`}
      >
        <PlayerAvatar
          player={player}
          sizeClass={`${large ? 'h-16 w-16 text-xl' : 'h-[52px] w-[52px] text-base'} ${muted ? MUTED : ''}`}
        />
      </span>
      <span
        className={`mt-1.5 max-w-full truncate leading-tight font-bold ${muted ? 'text-[#C9CDD3]' : 'text-[#F3F4F6]'} ${large ? 'text-[13px]' : 'text-xs'}`}
      >
        {isMe ? 'Du' : player.nickname}
      </span>
      {player.sttClass && (
        <span className="max-w-full truncate text-[11px] leading-tight font-semibold text-[#9CA3AF]">
          {shortLevel(player.sttClass)}
        </span>
      )}
    </button>
  );
}

/** Überlappende kleine Gesichter in einer zugeklappten Zeile; auf ganz schmalen Handys nur drei. */
function FaceStack({ players, muted }) {
  return (
    <span aria-hidden="true" className="flex -space-x-2">
      {players.slice(0, 5).map((p, i) => (
        <span
          key={p.id}
          className={`rounded-full ring-2 ${muted ? 'ring-[#060708]' : 'ring-[#181A1E]'} ${i >= 3 ? 'max-[359px]:hidden' : ''}`}
        >
          <PlayerAvatar player={p} sizeClass={`h-8 w-8 text-xs ${muted ? MUTED : ''}`} />
        </span>
      ))}
    </span>
  );
}

/** Zeile zum Auf- und Zuklappen: Titel, Gesichter und Anzahl, offen mit allen Namen. note: Satz unter den Leuten. Das eigene Niveau (mine) ist zuerst offen und hat zugeklappt wegen des langen Titels keine Gesichter. paused: mit Pause-Symbol und gedämpften Gesichtern. */
function Group({ title, titleClass = 'text-[#F3F4F6]', players, meId, note, mine = false, paused = false, onSelect }) {
  const [open, setOpen] = useState(mine);
  const [showAll, setShowAll] = useState(false);
  // Für eine einzige weitere Person lohnt sich der Knopf nicht
  const shown = showAll || players.length <= FIRST_FACES + 1 ? players : players.slice(0, FIRST_FACES);
  return (
    <div className="border-t border-[#24272D]">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="flex min-h-14 w-full items-center gap-3 text-left"
      >
        {paused && <PauseBadge />}
        <span className={`shrink-0 text-sm font-extrabold ${mine || paused ? '' : 'w-[86px]'} ${titleClass}`}>
          {title}
        </span>
        <span className="min-w-0 flex-1">{!open && !mine && <FaceStack players={players} muted={paused} />}</span>
        <span className="text-sm font-bold text-[#8E95A2]">{players.length}</span>
        <ChevronDown
          aria-hidden="true"
          className={`h-4 w-4 shrink-0 text-[#8E95A2] ${open ? 'rotate-180' : ''}`}
          strokeWidth={2.5}
        />
      </button>
      {open && (
        <div className="space-y-3 pt-1 pb-4">
          {shown.length > 0 && (
            <div className="grid grid-cols-4 gap-x-2 gap-y-3.5">
              {shown.map((p) => (
                <Face key={p.id} player={p} isMe={p.id === meId} muted={paused} onSelect={onSelect} />
              ))}
            </div>
          )}
          {note && <p className="text-xs text-[#C9CDD3]">{note}</p>}
          {shown.length < players.length && (
            <button
              type="button"
              onClick={() => setShowAll(true)}
              className="-mb-3 h-11 w-full text-[13px] font-bold text-[#DE754B]"
            >
              {players.length - shown.length} weitere zeigen
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/** „Neu im … dabei“ in einer eigenen Box. Ab vier Leuten eine Reihe zum seitlichen Wischen, das angeschnittene Bild zeigt es. */
function Newcomers({ players, month, meId, onSelect }) {
  const swipe = players.length > 3;
  return (
    <section className="rounded-3xl border border-[#24272D] bg-[#181A1E] p-4">
      <div className="flex items-baseline justify-between">
        <span className="text-xs font-black tracking-wide text-[#DE754B] uppercase">Neu im {month} dabei</span>
        <span className="text-sm font-bold text-[#8E95A2]">{players.length}</span>
      </div>
      <div
        className={
          swipe
            ? '-mx-4 mt-2 flex snap-x scroll-px-4 gap-2 overflow-x-auto px-4 pt-2 pb-1 [scrollbar-width:none] sm:[scrollbar-width:thin]'
            : 'mt-4 grid grid-cols-3 gap-2'
        }
      >
        {players.map((p) => (
          <div key={p.id} className={`flex flex-col items-center ${swipe ? 'w-[88px] shrink-0 snap-start' : ''}`}>
            <Face player={p} isMe={p.id === meId} large onSelect={onSelect} />
          </div>
        ))}
      </div>
    </section>
  );
}

const levelTitle = (band) => (band.id === 'Hobby' ? band.label : `Niveau ${band.label}`);

/**
 * „Wer spielt im …?“ – je Niveau eine Zeile zum Aufklappen, das eigene zuerst und offen. Darunter in eigenen Boxen
 * alle, die zum ersten Mal mitspielen, und die Pausierten, die ja nicht mitspielen.
 * totals: Leute und Ligen (siehe leagueTotals), null solange die Zahl der Ligen noch nicht feststeht.
 * inviteHref: Link zu WhatsApp mit der Einladung, null blendet das Einladen aus.
 */
export function MonthPreview({ me, preview, nextMonth, totals, registered, inviteHref, onSelectMember }) {
  // Ganz allein braucht es keinen Hinweis, dass man neu ist
  const newcomers = preview.total > 1 ? preview.newcomers : [];
  const myLevel = registered ? [me, ...preview.sameLevel] : preview.sameLevel;
  let note = null;
  if (preview.sameLevel.length === 0) {
    if (!registered) note = 'Noch niemand dabei.';
    else note = preview.total === 1 ? 'Bisher bist nur du dabei.' : 'Hier bist bisher nur du.';
  }
  const common = { meId: me.id, onSelect: onSelectMember };
  return (
    <>
      <section className="rounded-3xl border border-[#24272D] bg-[#181A1E] p-4">
        <div className="text-xs font-black tracking-wide text-[#DE754B] uppercase">Wer spielt im {nextMonth}?</div>
        <div className="mt-3 mb-4 flex items-baseline gap-2">
          <span className="text-3xl leading-none font-black text-[#F4ECC2]">{totals?.people ?? preview.total}</span>
          <span className="text-sm font-bold text-[#8E95A2]">
            {totals ? (
              <>
                Leute in{' '}
                <span className="text-[#F4ECC2]">
                  {totals.leagues} {totals.leagues === 1 ? 'Liga' : 'Ligen'}
                </span>
              </>
            ) : preview.total === 1 ? (
              'Person ist dabei'
            ) : (
              'Leute sind dabei'
            )}
          </span>
        </div>
        {inviteHref && <InviteRow month={nextMonth} href={inviteHref} />}

        <Group
          key={preview.myBand}
          title={`Auf deinem Niveau (${LEVEL_BANDS.find((b) => b.id === preview.myBand).label})`}
          titleClass="text-[#DE754B]"
          players={myLevel}
          note={note}
          mine
          {...common}
        />
        {preview.others.map(({ band, players }) => (
          <Group key={band.id} title={levelTitle(band)} players={players} {...common} />
        ))}
      </section>

      {newcomers.length > 0 && (
        <Newcomers players={newcomers} month={nextMonth} meId={me.id} onSelect={onSelectMember} />
      )}
      {preview.paused.length > 0 && (
        <section className="rounded-3xl border border-[#24272D] px-4 [&>div]:border-t-0">
          <Group title="Pausiert" titleClass="text-[#C9CDD3]" players={preview.paused} paused {...common} />
        </section>
      )}
    </>
  );
}

/**
 * Stand für den nächsten Monat, wie ihn „Meine Spiele“ zeigt: dabei oder pausiert und wie viele mitspielen.
 * Wer angemeldet ist, sieht das erst ab dem 20. (sonst null), eine Pause oder Sperre steht immer da.
 * Eine Sperre gilt nur für den laufenden Monat, für den nächsten zählt sie wie eine Pause.
 * phase: Phase des laufenden Monats (siehe rules/deadlines), ohne laufenden Monat 'open'.
 * bannedUntil: Name des Monats nach der Sperre, wenn die Pflichtspiele nicht mehr möglich sind, sonst null.
 */
export function nextMonthStatus({ status, phase, nextMonth, total, sameLevel, bannedUntil = null }) {
  if (status === 'excluded') return null;
  if (status === 'active' && bannedUntil) {
    return {
      registered: false,
      banned: true,
      title: `Du bist im ${nextMonth} gesperrt`,
      detail: `Im ${bannedUntil} kannst du wieder mitspielen`,
      note: null,
      action: 'Ansehen',
    };
  }
  const frozen = phase === 'rosterFrozen' || phase === 'resultsLocked';
  const registered = status === 'active';
  if (registered && phase === 'open') return null;
  return {
    registered,
    title: registered ? `Du bist im ${nextMonth} angemeldet` : `Du pausierst im ${nextMonth}`,
    detail: registered ? null : countText({ total, sameLevel }),
    note: frozen ? 'Anmeldung geschlossen' : null,
    action: registered || frozen ? 'Ansehen' : 'Mitspielen',
  };
}

/** Hinweis auf offene Spiele: fehlende Pflichtspiele, oder dass sie geschafft und noch andere Spiele offen sind. */
export function openGamesText({ missing, open }, { resultLock, nextMonth }) {
  const until = formatLock(resultLock);
  if (missing > open) {
    return {
      icon: '!',
      title: 'Pflichtspiele nicht mehr möglich',
      detail: `Noch ${open} ${open === 1 ? 'Spiel' : 'Spiele'} offen, bis ${until}`,
    };
  }
  if (missing > 0) {
    return {
      icon: missing,
      title: `Noch ${missing} ${missing === 1 ? 'Pflichtspiel' : 'Pflichtspiele'} im ${monthOnly.format(resultLock)}`,
      detail: `Bis ${until}, sonst im ${nextMonth} gesperrt`,
    };
  }
  return {
    icon: '✓',
    title: 'Pflichtspiele geschafft',
    detail: `Noch ${open} ${open === 1 ? 'Spiel' : 'Spiele'} offen, bis ${until}`,
  };
}

/** Box ganz oben in „Meine Spiele“: Begrüssung (falls es eine gibt) und Stand für den nächsten Monat. */
export function NextMonthCard({ greeting, me, preview, phase, nextMonth, games, resultLock, bannedUntil, onOpen }) {
  const st = nextMonthStatus({
    status: me.status,
    phase,
    nextMonth,
    total: preview.total,
    sameLevel: preview.sameLevel.length,
    bannedUntil,
  });
  if (!greeting && !st) return null;
  return (
    <div className="rounded-3xl border border-[#24272D] bg-[#181A1E] px-4">
      {greeting && (
        <div className="space-y-2 pt-5 pb-4">
          <div className="text-sm font-black tracking-wide text-[#DE754B] uppercase">{greeting.title}</div>
          <p className="text-base text-[#E5E7EB]">{greeting.text}</p>
        </div>
      )}
      {games && (
        <InfoRow
          className={greeting ? 'border-t border-[#24272D]' : ''}
          {...openGamesText(games, { resultLock, nextMonth })}
        />
      )}
      {st && (
        <button
          type="button"
          onClick={onOpen}
          className={`flex w-full items-center gap-3 py-4 text-left ${greeting || games ? 'border-t border-[#24272D]' : ''}`}
        >
          {st.banned && <OpenBadge>!</OpenBadge>}
          {st.registered && (
            <span
              aria-hidden="true"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#DE754B] text-sm font-black text-[#060708]"
            >
              ✓
            </span>
          )}
          {!st.registered && !st.banned && <PauseBadge />}
          <span className="min-w-0 flex-1">
            <span className="flex items-baseline justify-between gap-2">
              <b className="text-base text-[#F3F4F6]">{st.title}</b>
              <span className="shrink-0 text-xs font-extrabold whitespace-nowrap text-[#DE754B]">
                {st.action === 'Ansehen' ? <span className="sr-only">Ansehen</span> : st.action}{' '}
                <span aria-hidden="true">→</span>
              </span>
            </span>
            {st.detail && <span className="block text-sm text-[#9CA3AF]">{st.detail}</span>}
            {st.note && <span className="block text-sm text-[#9CA3AF]">{st.note}</span>}
          </span>
        </button>
      )}
    </div>
  );
}
