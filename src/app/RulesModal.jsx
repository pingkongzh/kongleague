// „Unsere KONGLeague“ – alle Regeln der Monatsliga auf einen Blick.
// Gestaltung nach Fabios Vorlage „Infobox – Handy“ (Dezember 2026).
// Inhalt auf dem Stand von src/rules und der Datenbank (Fristen, Sperre, Auf-/Abstieg).

import { useEffect } from 'react';
import { buildWhatsAppLink } from '../lib/whatsapp';

/**
 * WhatsApp-Nummer für „Fragen? Kontakt per WhatsApp“ (Club-Admin Fabio, „Pärkli“).
 * Steht bewusst im Code: Der Knopf erscheint auch vor dem Login. Leer = ausgeblendet.
 */
export const CLUB_CONTACT_PHONE = '+41762696689';

const ACCENT = '#DE754B';

const RANKING = [
  'Punkte',
  'mehr gespielte Partien',
  'Satzdifferenz',
  'gewonnene Sätze',
  'direkte Begegnung',
  'Los',
];

const DEADLINES = [
  { when: 'vorletzter Tag, 20:00 Uhr', what: 'An- und Abmelden für den nächsten Monat schliesst' },
  { when: 'letzter Tag, 22:00 Uhr', what: 'Resultate, Korrekturen und Anfechtungen schliessen' },
  { when: '1., 00:00 Uhr', what: 'Monatswechsel: neue Ligen und neuer Spielplan' },
];

const icon = (paths) => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke={ACCENT}
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    {paths}
  </svg>
);

const ICONS = {
  people: icon(
    <>
      <circle cx="9" cy="8" r="3.2" />
      <path d="M3.5 19c.8-3 3-4.6 5.5-4.6s4.7 1.6 5.5 4.6" />
      <circle cx="17" cy="9" r="2.4" />
      <path d="M16 14.6c2.3.1 3.9 1.5 4.5 4.4" />
    </>
  ),
  sheet: icon(
    <>
      <path d="M5 4h14v16H5z" />
      <path d="M8.5 9h7M8.5 13h7M8.5 17h4" />
    </>
  ),
  bars: icon(<path d="M5 20V10M12 20V4M19 20v-7" />),
  check: icon(<path d="M5 12.5l4.5 4.5L19 7.5" />),
  updown: icon(<path d="M8 19V5M4 9l4-4 4 4M16 5v14M12 15l4 4 4-4" />),
  calendar: icon(
    <>
      <rect x="4" y="5" width="16" height="15" rx="2" />
      <path d="M4 10h16M9 3v4M15 3v4" />
    </>
  ),
  clock: icon(
    <>
      <circle cx="12" cy="12" r="8" />
      <path d="M12 8v4.5l3 2" />
    </>
  ),
  plus: icon(<path d="M12 5v14M5 12h14" />),
  info: icon(
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 11v5M12 7.6v.2" />
    </>
  ),
  trophy: icon(
    <>
      <path d="M8 4h8v5a4 4 0 0 1-8 0z" />
      <path d="M8 6H5v1.5A3 3 0 0 0 8 10.5M16 6h3v1.5a3 3 0 0 1-3 3M12 13v4M9 20h6" />
    </>
  ),
};

function Section({ iconName, title, children }) {
  return (
    <section className="rounded-[18px] border border-[#23262D] bg-[#14161A] px-[18px] pt-[18px] pb-4">
      <div className="mb-3 flex items-center gap-2.5">
        <div className="flex h-8 w-8 flex-none items-center justify-center rounded-[10px] bg-[#2A1811]">
          {ICONS[iconName]}
        </div>
        <h2 className="m-0 text-base font-extrabold tracking-[0.01em] text-[#F4ECC2]">{title}</h2>
      </div>
      {children}
    </section>
  );
}

function Point({ children, last = false }) {
  return (
    <div className={`flex gap-2.5 text-sm leading-normal text-[#E5E7EB] ${last ? '' : 'mb-[9px]'}`}>
      <span className="mt-2 h-1.5 w-1.5 flex-none rounded-full bg-[#DE754B]" />
      <span>{children}</span>
    </div>
  );
}

function Tag({ children, className = 'bg-[#2A1811] text-[#DE754B]' }) {
  return (
    <span className={`rounded-full px-2 py-[3px] text-[11px] font-extrabold tracking-[0.06em] uppercase ${className}`}>
      {children}
    </span>
  );
}

function Hint({ iconName, children, warm = false }) {
  return (
    <div
      className={`flex items-start gap-2.5 rounded-xl px-3.5 py-3 ${
        warm ? 'bg-[#2A1811]' : 'border border-[#2B2F37] bg-[#060708]'
      }`}
    >
      <span className="mt-px flex-none">{ICONS[iconName]}</span>
      <span className={`text-[13px] leading-normal ${warm ? 'text-[#F4ECC2]' : 'text-[#C9CDD3]'}`}>{children}</span>
    </div>
  );
}

/** Schritt im Ablauf „Resultate“: Kreis, Linie, Titel, Text. */
function Step({ marker, title, tag, children, last = false }) {
  return (
    <div className="flex gap-3.5">
      <div className="flex w-[30px] flex-none flex-col items-center">
        {marker}
        {!last && <span className="my-1 w-0.5 flex-1 bg-[#DE754B] opacity-45" />}
      </div>
      <div className={last ? 'pt-1' : 'pt-1 pb-4'}>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[15px] font-extrabold text-[#F4ECC2]">{title}</span>
          {tag && <Tag>{tag}</Tag>}
        </div>
        <div className="mt-0.5 text-sm leading-normal text-[#E5E7EB]">{children}</div>
      </div>
    </div>
  );
}

const stepNumber = (n, filled = false) => (
  <span
    className={`box-border flex h-[30px] w-[30px] items-center justify-center rounded-full text-sm font-black ${
      filled ? 'bg-[#DE754B] text-[#060708]' : 'border-2 border-[#DE754B] bg-[#060708] text-[#DE754B]'
    }`}
  >
    {n}
  </span>
);

function LeagueRow({ name, up, down }) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-xl border border-[#2B2F37] bg-[#060708] px-3 py-2.5">
      <span className="text-sm font-extrabold text-[#F4ECC2]">{name}</span>
      <span className="flex gap-1.5">
        {up && <Tag className="bg-[#2A1811] text-[#F4ECC2]">Erster ↑</Tag>}
        {down && <Tag className="border border-[#2B2F37] bg-[#1A1C21] text-[#C9CDD3]">Letzter ↓</Tag>}
      </span>
    </div>
  );
}

function Swap() {
  return (
    <div className="flex h-6 items-center justify-center gap-1.5 text-[11px] font-bold text-[#DE754B]">
      <span className="h-2 w-px bg-[#DE754B]" />⇅ Tausch<span className="h-2 w-px bg-[#DE754B]" />
    </div>
  );
}

function Tile({ value, label, small = false }) {
  return (
    <div className="rounded-[14px] border border-[#23262D] bg-[#14161A] px-2.5 py-3">
      <div className={`${small ? 'text-lg' : 'text-xl'} font-black text-[#F4ECC2]`}>{value}</div>
      <div className="mt-0.5 text-xs text-[#9CA3AF]">{label}</div>
    </div>
  );
}

export function RulesModal({ onClose }) {
  // Mit der Escape-Taste schliessen; Seite dahinter nicht mitscrollen
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
    };
  }, [onClose]);

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex justify-center bg-black/70 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Unsere KONGLeague – so funktioniert die Liga"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-[440px] flex-col overflow-y-auto overscroll-contain bg-[#060708] text-[#F3F4F6] sm:h-auto sm:max-h-[92dvh] sm:rounded-[22px] sm:border sm:border-[#23262D]"
      >
        <div className="sticky top-0 z-[2] flex items-center justify-between border-b border-[#1D2026] bg-[#060708] px-[18px] pt-4 pb-3.5">
          <div className="flex items-center gap-2">
            <div className="h-2 w-2 rounded-full bg-[#DE754B]" />
            <span className="text-xs font-extrabold tracking-[0.14em] text-[#F4ECC2]">PINGKONG LEAGUE</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Schliessen"
            className="flex h-11 w-11 items-center justify-center rounded-full border border-[#2B2F37] bg-[#14161A] text-[#D1D5DB] hover:text-[#F4ECC2]"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>

        <div className="flex flex-col gap-3.5 px-[18px] pt-[22px] pb-2">
          <div className="flex flex-col gap-1.5">
            <h1 className="m-0 text-[30px] leading-[1.1] font-black tracking-[-0.01em] text-[#F4ECC2]">
              Unsere KONGLeague
            </h1>
            <p className="m-0 text-sm leading-normal text-[#9CA3AF]">
              Die freiwillige Monatsliga von PINGKONG: jeden Monat neue Gruppen, Auf- und Abstieg.
            </p>
          </div>

          <div className="rounded-[20px] bg-[#DE754B] px-[18px] py-5 text-[#060708]">
            <p className="m-0 mb-2 text-[22px] leading-[1.2] font-black">Für alle Levels – auch für komplette Anfänger.</p>
            <p className="m-0 text-[15px] leading-normal font-medium">
              Du lernst schnell neue Leute kennen und kannst dich mit ihnen messen.
            </p>
          </div>

          <div className="flex flex-col gap-2.5 rounded-2xl border border-[#23262D] bg-[#14161A] px-4 py-3.5">
            {[
              <>
                Du hast jeden Monat nur <b className="text-[#F4ECC2]">1–3 Pflichtspiele</b>, je nach Gruppengrösse.
              </>,
              <>Du kannst jederzeit im Vormonat für den nächsten Monat pausieren und entscheidest selber, wann du wieder einsteigst.</>,
            ].map((text, i) => (
              <div key={i} className="flex items-start gap-2.5">
                <span className="mt-0.5 flex-none">{ICONS.check}</span>
                <span className="text-[15px] leading-[1.45] text-[#F3F4F6]">{text}</span>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-3 gap-2">
            <Tile value="3–5" label="Spieler pro Liga" />
            <Tile value="Best-of-5" label="3:0, 3:1, 3:2" small />
            <Tile value="2 / 0" label="Punkte Sieg / Niederlage" />
          </div>
        </div>

        <div className="flex flex-col gap-3 px-[18px] pt-3 pb-8">
          <Section iconName="people" title="Ligen und Spiele">
            <Point>Jeden Kalendermonat spielst du in einer Liga mit 3–5 Spielern, jeder gegen jeden.</Point>
            <Point>
              Termine machst du selbst mit deinen Gegnern ab. Du kannst jeden Spieler mit einem Klick auf
              WhatsApp anschreiben.
            </Point>
            <Point last>Gespielt wird Best-of-5. Ein Sieg gibt 2 Punkte, eine Niederlage 0.</Point>
          </Section>

          <Section iconName="sheet" title="Resultate">
            <div className="flex flex-col">
              <Step marker={stepNumber(1, true)} title="Eintragen">
                Einer der beiden Spieler trägt das Resultat ein.
              </Step>
              <Step marker={stepNumber(2)} title="Korrigieren" tag="24 h">
                Der Gegner kann es 24 Stunden lang korrigieren.
              </Step>
              <Step marker={stepNumber(3)} title="Anfechten" tag="bis Resultatsperre">
                Danach ist das Resultat anfechtbar bis zur Resultatsperre am letzten Tag um 22:00 Uhr.
              </Step>
              <Step
                last
                title="Admin entscheidet"
                marker={
                  <span className="flex h-[30px] w-[30px] items-center justify-center rounded-full bg-[#F4ECC2] text-[#060708]">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M5 12.5l4.5 4.5L19 7.5" />
                    </svg>
                  </span>
                }
              >
                Danach ist die Partie abgeschlossen. Bis zum Entscheid zählt das eingetragene Resultat.
              </Step>
            </div>
            <div className="mt-4">
              <Hint iconName="clock">
                <b className="text-[#F4ECC2]">Kurz vor Monatsende:</b> Wird ein Resultat in den letzten 24
                Stunden vor der Resultatsperre eingetragen, sind Korrigieren und Anfechten sofort möglich.
              </Hint>
            </div>
          </Section>

          <Section iconName="bars" title="Tabelle">
            <p className="m-0 mb-2.5 text-sm text-[#9CA3AF]">Die Rangfolge in der Liga:</p>
            <ol className="m-0 flex list-none flex-col gap-1.5 p-0">
              {RANKING.map((text, i) => (
                <li key={text} className="flex items-center gap-2.5 text-sm text-[#E5E7EB]">
                  <span className="flex h-6 w-6 flex-none items-center justify-center rounded-lg border border-[#2B2F37] bg-[#060708] text-xs font-extrabold text-[#DE754B]">
                    {i + 1}
                  </span>
                  <span>{text}</span>
                </li>
              ))}
            </ol>
          </Section>

          <Section iconName="check" title="Pflichtspiele">
            <p className="m-0 mb-3 text-sm leading-normal text-[#E5E7EB]">Pflicht sind alle möglichen Spiele minus eines.</p>
            <div className="mb-3 grid grid-cols-3 gap-2">
              {[
                ['3er-Liga', 1],
                ['4er-Liga', 2],
                ['5er-Liga', 3],
              ].map(([label, n]) => (
                <div key={label} className="rounded-xl border border-[#2B2F37] bg-[#060708] p-2.5 text-center">
                  <div className="text-xs text-[#9CA3AF]">{label}</div>
                  <div className="text-xl font-black text-[#F4ECC2]">{n}</div>
                </div>
              ))}
            </div>
            <p className="m-0 text-[13px] leading-normal text-[#9CA3AF]">
              In der Tabelle steht neben jedem Spieler, wie viele Spiele er von den möglichen gespielt hat.{' '}
              <span className="font-bold text-[#DE754B]">Orange</span> heisst: Die Pflichtspiele fehlen noch.
            </p>
          </Section>

          <Section iconName="updown" title="Auf- und Abstieg">
            <div className="mb-4">
              <div className="mb-2 text-[11px] font-extrabold tracking-[0.08em] text-[#9CA3AF] uppercase">
                Beispiel mit 4 Ligen
              </div>
              <LeagueRow name="Liga 1" down />
              <Swap />
              <LeagueRow name="Liga 2" up down />
              <Swap />
              <LeagueRow name="Liga 3" up down />
              <Swap />
              <LeagueRow name="Liga 4" up />
              <p className="m-0 mt-2.5 text-[13px] leading-normal text-[#9CA3AF]">
                Liga 1 ist die oberste Liga: Dort gibt es keinen Aufstieg. Aus Liga 4, der untersten, steigt
                niemand ab.
              </p>
            </div>
            <Point>Am Monatsende tauscht an jeder Ligagrenze der Erste der unteren Liga mit dem Letzten der oberen.</Point>
            <Point>Aufsteigen kann nur, wer seine Pflichtspiele erreicht hat. Sonst steigt der Nächstplatzierte auf.</Point>
            <Point>Der Letzte der oberen Liga steigt immer ab, auch wenn niemand aufsteigt.</Point>
            <Point last>Danach werden die Ligen auf 3–5 Spieler ausgeglichen. Unter 3 Anmeldungen gibt es keine Liga.</Point>
            <div className="mt-3.5">
              <Hint iconName="info">
                <b className="text-[#F4ECC2]">Gut zu wissen:</b> Wegen des Ausgleichs kann es je nach
                Anmeldezahlen vorkommen, dass du im Folgemonat in einer anderen Liga spielst, obwohl du weder
                auf- noch abgestiegen bist.
              </Hint>
            </div>
          </Section>

          <Section iconName="calendar" title="Anmeldung, Pause und Sperre">
            <div className="mb-3 rounded-xl bg-[#2A1811] px-3.5 py-3 text-sm leading-normal font-semibold text-[#F4ECC2]">
              Solange du spielst, bist du automatisch für jeden neuen Monat angemeldet.
            </div>
            <div className="flex flex-col gap-2.5">
              <div className="flex items-start gap-3">
                <Tag className="min-w-16 flex-none bg-[#1E2A3A] text-center text-[#BFD7F2]">Pausiert</Tag>
                <span className="text-sm leading-normal text-[#E5E7EB]">
                  Du meldest dich freiwillig für den nächsten Monat ab. Danach musst du dich selbst wieder
                  anmelden.
                </span>
              </div>
              <div className="flex items-start gap-3">
                <Tag className="min-w-16 flex-none bg-[#3A1C1C] text-center text-[#F6C3C3]">Gesperrt</Tag>
                <span className="text-sm leading-normal text-[#E5E7EB]">
                  Wer seine Pflichtspiele nicht erreicht, setzt den nächsten Monat aus. Für den Monat danach
                  meldest du dich mit einem Klick im Monats-Tab wieder an.
                </span>
              </div>
            </div>
            <p className="m-0 mt-3 text-[13px] leading-normal text-[#9CA3AF]">
              An- und Abmelden geht bis zum vorletzten Tag des Monats um 20:00 Uhr. Danach steht der Kader fest.
            </p>
          </Section>

          <Section iconName="clock" title="Fristen">
            <div className="flex flex-col">
              {DEADLINES.map((d, i) => (
                <div key={d.when} className="flex gap-3">
                  <div className="flex w-3 flex-none flex-col items-center">
                    <span className="mt-[5px] h-2.5 w-2.5 rounded-full bg-[#DE754B]" />
                    {i < DEADLINES.length - 1 && <span className="my-1 w-0.5 flex-1 bg-[#2B2F37]" />}
                  </div>
                  <div className={i < DEADLINES.length - 1 ? 'pb-3.5' : ''}>
                    <div className="text-[13px] font-extrabold text-[#F4ECC2]">{d.when}</div>
                    <div className="mt-0.5 text-sm leading-[1.45] text-[#E5E7EB]">{d.what}</div>
                  </div>
                </div>
              ))}
            </div>
          </Section>

          <Section iconName="plus" title="Neu dabei und Rückkehr">
            <Point>Wer sich registriert, steigt ab dem nächsten Monat ein, nicht mitten im Monat.</Point>
            <Point>Die Startliga richtet sich nach deinem Level:</Point>
            <div className="mt-0.5 mb-3 ml-4 grid grid-cols-2 gap-2">
              <div className="rounded-xl border border-[#2B2F37] bg-[#060708] p-2.5">
                <div className="text-xs text-[#9CA3AF]">Hobby &amp; D-Niveau</div>
                <div className="mt-0.5 text-sm font-extrabold text-[#F4ECC2]">unterste Liga</div>
              </div>
              <div className="rounded-xl border border-[#2B2F37] bg-[#060708] p-2.5">
                <div className="text-xs text-[#9CA3AF]">A, B und C-Niveau</div>
                <div className="mt-0.5 text-sm font-extrabold text-[#F4ECC2]">Liga 2</div>
              </div>
            </div>
            <div className="mb-3 ml-4">
              <Hint iconName="trophy" warm>
                <b>Liga 1 muss immer erkämpft werden.</b> Gute Spieler werden wenn möglich automatisch direkt
                in Liga 2 eingeteilt.
              </Hint>
            </div>
            <Point last>Wer nach einer Pause oder Sperre zurückkommt, startet wenn möglich in seiner letzten Liga, sonst nach Level.</Point>
          </Section>

          {CLUB_CONTACT_PHONE && (
            <div className="mt-2 flex flex-col items-center gap-3 rounded-[18px] border border-[#23262D] bg-[#14161A] p-[18px]">
              <p className="m-0 text-center text-[15px] leading-normal font-semibold text-[#F3F4F6]">
                Fragen? Ein Club-Admin hilft dir gerne weiter.
              </p>
              <a
                href={buildWhatsAppLink(CLUB_CONTACT_PHONE, 'Hoi, ich habe eine Frage zur PINGKONG League:')}
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-12 items-center justify-center gap-2.5 rounded-full bg-[#DE754B] px-[22px] text-[15px] font-extrabold text-[#060708] no-underline hover:text-[#060708]"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M4.5 19.5l1.2-3.6A8 8 0 1 1 8.4 18.6z" />
                  <path d="M9 10.5c.4 1.6 1.9 3.1 3.5 3.5l1.2-1 1.8.8-.4 1.6c-3.2.2-6.6-3.2-6.4-6.4l1.6-.4.8 1.8z" />
                </svg>
                Kontakt per WhatsApp
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
