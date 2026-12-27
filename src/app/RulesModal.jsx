// „Unsere KONGLeague“ – alle Regeln der Monatsliga auf einen Blick.
// Gestaltung nach Fabios Vorlage „Infobox – Handy“ (Dezember 2026).
// Deutsch und Englisch stehen direkt nebeneinander: t('deutsch', 'english'). Wer eine Regel ändert, ändert beide.
// Inhalt auf dem Stand von src/rules und der Datenbank (Fristen, Sperre, Auf-/Abstieg).

import { useEffect, useState } from 'react';
import { CloseButton } from '../components/CloseButton';
import { RulesVideo } from './RulesVideo';
import { readStorageJson, writeStorageJson } from '../lib/storage';

const ACCENT = '#DE754B';

const LANGUAGE_KEY = 'pk-rules-language';

const ranking = (t) => [
  t('Punkte', 'Points'),
  t('mehr gespielte Partien', 'more matches played'),
  t('Satzdifferenz', 'set difference'),
  t('gewonnene Sätze', 'sets won'),
  t('direkte Begegnung', 'head-to-head result'),
  t('Los', 'drawing lots'),
];

const deadlines = (t) => [
  {
    when: t('letzter Tag, 22:00 Uhr', 'last day, 22:00'),
    what: t(
      'Letzte Resultate und Forfaits, An- und Abmelden für den nächsten Monat. Bestätigen geht bis Mitternacht.',
      'Last results and forfeits, signing up or pausing for the next month. You can confirm results until midnight.',
    ),
  },
  {
    when: t('1., 00:00 Uhr', '1st, 00:00'),
    what: t('Monatswechsel: neue Ligen und neuer Spielplan', 'New month: new leagues and a new schedule'),
  },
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
  lock: icon(
    <>
      <rect x="5" y="11" width="14" height="9" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </>,
  ),
  people: icon(
    <>
      <circle cx="9" cy="8" r="3.2" />
      <path d="M3.5 19c.8-3 3-4.6 5.5-4.6s4.7 1.6 5.5 4.6" />
      <circle cx="17" cy="9" r="2.4" />
      <path d="M16 14.6c2.3.1 3.9 1.5 4.5 4.4" />
    </>,
  ),
  sheet: icon(
    <>
      <path d="M5 4h14v16H5z" />
      <path d="M8.5 9h7M8.5 13h7M8.5 17h4" />
    </>,
  ),
  bars: icon(<path d="M5 20V10M12 20V4M19 20v-7" />),
  check: icon(<path d="M5 12.5l4.5 4.5L19 7.5" />),
  updown: icon(<path d="M8 19V5M4 9l4-4 4 4M16 5v14M12 15l4 4 4-4" />),
  calendar: icon(
    <>
      <rect x="4" y="5" width="16" height="15" rx="2" />
      <path d="M4 10h16M9 3v4M15 3v4" />
    </>,
  ),
  clock: icon(
    <>
      <circle cx="12" cy="12" r="8" />
      <path d="M12 8v4.5l3 2" />
    </>,
  ),
  plus: icon(<path d="M12 5v14M5 12h14" />),
  info: icon(
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 11v5M12 7.6v.2" />
    </>,
  ),
  trophy: icon(
    <>
      <path d="M8 4h8v5a4 4 0 0 1-8 0z" />
      <path d="M8 6H5v1.5A3 3 0 0 0 8 10.5M16 6h3v1.5a3 3 0 0 1-3 3M12 13v4M9 20h6" />
    </>,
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

function LeagueRow({ t, name, up, down }) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-xl border border-[#2B2F37] bg-[#060708] px-3 py-2.5">
      <span className="text-sm font-extrabold text-[#F4ECC2]">{name}</span>
      <span className="flex gap-1.5">
        {up && <Tag className="bg-[#2A1811] text-[#F4ECC2]">{t('Erster ↑', 'First ↑')}</Tag>}
        {down && <Tag className="border border-[#2B2F37] bg-[#1A1C21] text-[#C9CDD3]">{t('Letzter ↓', 'Last ↓')}</Tag>}
      </span>
    </div>
  );
}

function Swap({ t }) {
  return (
    <div className="flex h-6 items-center justify-center gap-1.5 text-[11px] font-bold text-[#DE754B]">
      <span className="h-2 w-px bg-[#DE754B]" />⇅ {t('Tausch', 'Swap')}
      <span className="h-2 w-px bg-[#DE754B]" />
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

/** Zeigt nur die andere Sprache, im gleichen Stil wie der Schliessen-Knopf daneben. */
function LanguageButton({ language, onChange }) {
  const [other, name] = language === 'en' ? ['de', 'Deutsch'] : ['en', 'English'];
  return (
    <button
      type="button"
      lang={other}
      onClick={() => onChange(other)}
      className="flex h-11 items-center rounded-xl bg-[#202329] px-3.5 text-[13px] font-bold text-[#D1D5DB] hover:text-[#F4ECC2]"
    >
      {name}
    </button>
  );
}

export function RulesModal({ onClose }) {
  const [language, setLanguage] = useState(() => (readStorageJson(LANGUAGE_KEY, 'de') === 'en' ? 'en' : 'de'));
  const t = (de, en) => (language === 'en' ? en : de);
  const changeLanguage = (next) => {
    setLanguage(next);
    writeStorageJson(LANGUAGE_KEY, next);
  };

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
      aria-label={t('Unsere KONGLeague – so funktioniert die Liga', 'Our KONGLeague – how the league works')}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        lang={language}
        className="flex h-full w-full max-w-[440px] flex-col overflow-y-auto overscroll-contain bg-[#060708] text-[#F3F4F6] sm:h-auto sm:max-h-[92dvh] sm:rounded-[22px] sm:border sm:border-[#23262D]"
      >
        <div className="sticky top-0 z-[2] flex items-center justify-between border-b border-[#1D2026] bg-[#060708] py-4 pr-4 pl-[18px]">
          <div className="flex items-center gap-2">
            <div className="h-2 w-2 rounded-full bg-[#DE754B]" />
            <span className="text-xs font-extrabold tracking-[0.14em] whitespace-nowrap text-[#F4ECC2] max-[359px]:tracking-normal">
              PINGKONG LEAGUE
            </span>
          </div>
          <div className="flex items-center gap-2">
            <LanguageButton language={language} onChange={changeLanguage} />
            <CloseButton onClick={onClose} label={t('Schliessen', 'Close')} />
          </div>
        </div>

        <div className="flex flex-col gap-3.5 px-[18px] pt-[22px] pb-2">
          <div className="flex flex-col gap-1.5">
            <h1 className="m-0 text-[30px] leading-[1.1] font-black tracking-[-0.01em] text-[#F4ECC2]">
              {t('Unsere KONGLeague', 'Our KONGLeague')}
            </h1>
            <p className="m-0 text-sm leading-normal text-[#9CA3AF]">
              {t(
                'Die freiwillige Monatsliga von PINGKONG: jeden Monat neue Gruppen, Auf- und Abstieg.',
                'The voluntary monthly league at PINGKONG: new groups every month, with promotion and relegation.',
              )}
            </p>
          </div>

          <RulesVideo language={language} t={t} />

          <div className="rounded-[20px] bg-[#DE754B] px-[18px] py-5 text-[#060708]">
            <p className="m-0 mb-2 text-[22px] leading-[1.2] font-black">
              {t('Für alle Levels – auch für komplette Anfänger.', 'For all levels – complete beginners too.')}
            </p>
            <p className="m-0 text-[15px] leading-normal font-medium">
              {t(
                'Du lernst schnell neue Leute kennen und kannst dich mit ihnen messen.',
                'You quickly get to know new people and can compete with them.',
              )}
            </p>
          </div>

          <div className="flex flex-col gap-2.5 rounded-2xl border border-[#23262D] bg-[#14161A] px-4 py-3.5">
            {[
              <>
                {t('Du hast jeden Monat nur ', 'You only have ')}
                <b className="text-[#F4ECC2]">{t('1–3 Pflichtspiele', '1–3 mandatory matches')}</b>
                {t(', je nach Gruppengrösse.', ' a month, depending on the size of your group.')}
              </>,
              t(
                'Du kannst jederzeit im Vormonat für den nächsten Monat pausieren und entscheidest selber, wann du wieder einsteigst.',
                'You can pause the next month at any time during the month before, and you decide when to come back.',
              ),
            ].map((text, i) => (
              <div key={i} className="flex items-start gap-2.5">
                <span className="mt-0.5 flex-none">{ICONS.check}</span>
                <span className="text-[15px] leading-[1.45] text-[#F3F4F6]">{text}</span>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-3 gap-2">
            <Tile value="3–5" label={t('Spieler pro Liga', 'people per league')} />
            <Tile value="Best-of-5" label="3:0, 3:1, 3:2" small />
            <Tile value="2 / 0" label={t('Punkte Sieg / Niederlage', 'points win / loss')} />
          </div>
        </div>

        <div className="flex flex-col gap-3 px-[18px] pt-3 pb-8">
          <Section iconName="people" title={t('Ligen und Spiele', 'Leagues and matches')}>
            <Point>
              {t(
                'Jeden Kalendermonat spielst du in einer Liga mit 3–5 Spielern, jeder gegen jeden.',
                'Every calendar month you play in a league of 3–5 people, everyone against everyone.',
              )}
            </Point>
            <Point>
              {t(
                'Termine machst du selbst mit deinen Gegnern ab. Du kannst jeden Spieler mit einem Klick auf WhatsApp anschreiben.',
                'You arrange your matches directly with your opponents. One tap opens a WhatsApp chat with them.',
              )}
            </Point>
            <Point last>
              {t(
                'Gespielt wird Best-of-5. Ein Sieg gibt 2 Punkte, eine Niederlage 0.',
                'Matches are best of 5. A win gives you 2 points, a loss 0.',
              )}
            </Point>
          </Section>

          <Section iconName="sheet" title={t('Resultate', 'Results')}>
            <div className="flex flex-col">
              <Step marker={stepNumber(1, true)} title={t('Eintragen', 'Enter')}>
                {t(
                  'Jemand von euch trägt das Resultat ein. Es zählt sofort.',
                  'One of you enters the result. It counts right away.',
                )}
              </Step>
              <Step marker={stepNumber(2)} title={t('Bestätigen', 'Confirm')} tag="24 h">
                {t(
                  'Die andere Person tippt auf «Stimmt» oder trägt ein, was stimmt. Ohne Antwort gilt das Resultat nach 24 Stunden.',
                  'The other person taps «Stimmt» (correct) or enters the right result. Without an answer, the result is final after 24 hours.',
                )}
              </Step>
              <Step
                last
                title={t('Fix', 'Final')}
                marker={
                  <span className="flex h-[30px] w-[30px] items-center justify-center rounded-full bg-[#F4ECC2] text-[#060708]">
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M5 12.5l4.5 4.5L19 7.5" />
                    </svg>
                  </span>
                }
              >
                {t(
                  'Danach kann es nur noch ein Admin ändern. Seid ihr euch nicht einig, entscheidet ein Admin.',
                  "After that, only an admin can change it. If you don't agree, an admin decides.",
                )}
              </Step>
            </div>
            <div className="mt-4">
              <Hint iconName="clock">
                <b className="text-[#F4ECC2]">{t('Letzter Tag:', 'Last day:')}</b>{' '}
                {t(
                  'Eintragen geht bis 22:00 Uhr, bestätigen bis Mitternacht.',
                  'You can enter results until 22:00 and confirm them until midnight.',
                )}
              </Hint>
            </div>
          </Section>

          <Section iconName="bars" title={t('Tabelle', 'Standings')}>
            <p className="m-0 mb-2.5 text-sm text-[#9CA3AF]">
              {t('Die Rangfolge in der Liga:', 'How places in a league are decided:')}
            </p>
            <ol className="m-0 flex list-none flex-col gap-1.5 p-0">
              {ranking(t).map((text, i) => (
                <li key={text} className="flex items-center gap-2.5 text-sm text-[#E5E7EB]">
                  <span className="flex h-6 w-6 flex-none items-center justify-center rounded-lg border border-[#2B2F37] bg-[#060708] text-xs font-extrabold text-[#DE754B]">
                    {i + 1}
                  </span>
                  <span>{text}</span>
                </li>
              ))}
            </ol>
          </Section>

          <Section iconName="check" title={t('Pflichtspiele', 'Mandatory matches')}>
            <p className="m-0 mb-3 text-sm leading-normal text-[#E5E7EB]">
              {t('Pflicht sind alle möglichen Spiele minus eines.', 'All possible matches minus one are mandatory.')}
            </p>
            <div className="mb-3 grid grid-cols-3 gap-2">
              {[
                [t('3er-Liga', 'League of 3'), 1],
                [t('4er-Liga', 'League of 4'), 2],
                [t('5er-Liga', 'League of 5'), 3],
              ].map(([label, n]) => (
                <div key={label} className="rounded-xl border border-[#2B2F37] bg-[#060708] p-2.5 text-center">
                  <div className="text-xs text-[#9CA3AF]">{label}</div>
                  <div className="text-xl font-black text-[#F4ECC2]">{n}</div>
                </div>
              ))}
            </div>
            <p className="m-0 text-[13px] leading-normal text-[#9CA3AF]">
              {t(
                'In der Tabelle steht neben jedem Spieler, wie viele Spiele er von den möglichen gespielt hat.',
                'The standings show how many of their possible matches each person has played.',
              )}{' '}
              <span className="font-bold text-[#DE754B]">Orange</span>{' '}
              {t('heisst: Die Pflichtspiele fehlen noch.', 'means that mandatory matches are still missing.')}
            </p>
            <div className="mt-3.5">
              <Hint iconName="info">
                <b className="text-[#F4ECC2]">{t('Forfait:', 'Forfeit:')}</b>{' '}
                {t(
                  'Kannst du ein Spiel nicht spielen, tippe dort auf «Resultat» und dann auf «Forfait geben». Die andere Person gewinnt 3:0, und für sie zählt es als Pflichtspiel, für dich nicht. In der Statistik der Player Card zählt es für beide nicht. Zurücknehmen geht 24 Stunden lang.',
                  "If you can't play a match, tap «Resultat» there and then «Forfait geben». The other person wins 3:0 and it counts as a mandatory match for them, but not for you. It doesn't count in the Player Card statistics for either of you. You can take it back for 24 hours.",
                )}
              </Hint>
            </div>
          </Section>

          <Section iconName="updown" title={t('Auf- und Abstieg', 'Promotion and relegation')}>
            <div className="mb-4">
              <div className="mb-2 text-[11px] font-extrabold tracking-[0.08em] text-[#9CA3AF] uppercase">
                {t('Beispiel mit 4 Ligen', 'Example with 4 leagues')}
              </div>
              <LeagueRow t={t} name={t('Liga 1', 'League 1')} down />
              <Swap t={t} />
              <LeagueRow t={t} name={t('Liga 2', 'League 2')} up down />
              <Swap t={t} />
              <LeagueRow t={t} name={t('Liga 3', 'League 3')} up down />
              <Swap t={t} />
              <LeagueRow t={t} name={t('Liga 4', 'League 4')} up />
              <p className="m-0 mt-2.5 text-[13px] leading-normal text-[#9CA3AF]">
                {t(
                  'Liga 1 ist die oberste Liga: Dort gibt es keinen Aufstieg. Aus Liga 4, der untersten, steigt niemand ab.',
                  'League 1 is the top league, so nobody moves up from there. League 4 is the lowest, so nobody moves down.',
                )}
              </p>
            </div>
            <Point>
              {t(
                'Am Monatsende tauscht an jeder Ligagrenze der Erste der unteren Liga mit dem Letzten der oberen.',
                'At the end of the month, first place in the lower league swaps with last place in the league above.',
              )}
            </Point>
            <Point>
              {t(
                'Aufsteigen kann nur, wer seine Pflichtspiele erreicht hat. Sonst steigt der Nächstplatzierte auf.',
                'You can only move up if you have played your mandatory matches. Otherwise the next in line moves up.',
              )}
            </Point>
            <Point>
              {t(
                'Der Letzte der oberen Liga steigt immer ab, auch wenn niemand aufsteigt.',
                'Last place in the upper league always moves down, even if nobody moves up.',
              )}
            </Point>
            <Point last>
              {t(
                'Danach werden die Ligen auf 3–5 Spieler ausgeglichen. Unter 3 Anmeldungen gibt es keine Liga.',
                'The leagues are then balanced to 3–5 people each. With fewer than 3 sign-ups there is no league.',
              )}
            </Point>
            <div className="mt-3.5">
              <Hint iconName="info">
                <b className="text-[#F4ECC2]">{t('Gut zu wissen:', 'Good to know:')}</b>{' '}
                {t(
                  'Wegen des Ausgleichs kann es je nach Anmeldezahlen vorkommen, dass du im Folgemonat in einer anderen Liga spielst, obwohl du weder auf- noch abgestiegen bist.',
                  'Because of this balancing, depending on the number of sign-ups, you may play in a different league next month even though you were neither promoted nor relegated.',
                )}
              </Hint>
            </div>
          </Section>

          <Section iconName="calendar" title={t('Anmeldung, Pause und Sperre', 'Sign-up, pause and block')}>
            <div className="mb-3 rounded-xl bg-[#2A1811] px-3.5 py-3 text-sm leading-normal font-semibold text-[#F4ECC2]">
              {t(
                'Solange du spielst, bist du automatisch für jeden neuen Monat angemeldet.',
                'As long as you play, you are automatically signed up for every new month.',
              )}
            </div>
            <div className="flex flex-col gap-2.5">
              <div className="flex items-start gap-3">
                <Tag className="min-w-16 flex-none bg-[#1E2A3A] text-center text-[#BFD7F2]">
                  {t('Pausiert', 'Paused')}
                </Tag>
                <span className="text-sm leading-normal text-[#E5E7EB]">
                  {t(
                    'Du meldest dich freiwillig für den nächsten Monat ab. Danach musst du dich selbst wieder anmelden.',
                    'You choose to sit out the next month. After that, you need to sign up again yourself.',
                  )}
                </span>
              </div>
              <div className="flex items-start gap-3">
                <Tag className="min-w-16 flex-none bg-[#3A1C1C] text-center text-[#F6C3C3]">
                  {t('Gesperrt', 'Blocked')}
                </Tag>
                <span className="text-sm leading-normal text-[#E5E7EB]">
                  {t(
                    'Wer seine Pflichtspiele nicht erreicht, setzt den nächsten Monat aus. Für den Monat danach meldest du dich mit einem Klick im Monats-Tab wieder an.',
                    "If you don't play your mandatory matches, you sit out the next month. For the month after that, sign up again with one tap in the month tab.",
                  )}
                </span>
              </div>
            </div>
            <p className="m-0 mt-3 text-[13px] leading-normal text-[#9CA3AF]">
              {t(
                'An- und Abmelden geht bis zum letzten Tag des Monats um 22:00 Uhr.',
                'You can sign up or pause until 22:00 on the last day of the month.',
              )}
            </p>
          </Section>

          <Section iconName="clock" title={t('Fristen', 'Deadlines')}>
            <div className="flex flex-col">
              {deadlines(t).map((d, i, all) => (
                <div key={d.when} className="flex gap-3">
                  <div className="flex w-3 flex-none flex-col items-center">
                    <span className="mt-[5px] h-2.5 w-2.5 rounded-full bg-[#DE754B]" />
                    {i < all.length - 1 && <span className="my-1 w-0.5 flex-1 bg-[#2B2F37]" />}
                  </div>
                  <div className={i < all.length - 1 ? 'pb-3.5' : ''}>
                    <div className="text-[13px] font-extrabold text-[#F4ECC2]">{d.when}</div>
                    <div className="mt-0.5 text-sm leading-[1.45] text-[#E5E7EB]">{d.what}</div>
                  </div>
                </div>
              ))}
            </div>
          </Section>

          <Section iconName="plus" title={t('Neu dabei und Rückkehr', 'New or coming back')}>
            <Point>
              {t(
                'Wer sich registriert, steigt ab dem nächsten Monat ein, nicht mitten im Monat.',
                'When you register, you start the following month, not in the middle of a month.',
              )}
            </Point>
            <Point>
              {t('Die Startliga richtet sich nach deinem Level:', 'Your first league depends on your level:')}
            </Point>
            <div className="mt-0.5 mb-3 ml-4 grid grid-cols-2 gap-2">
              <div className="rounded-xl border border-[#2B2F37] bg-[#060708] p-2.5">
                <div className="text-xs text-[#9CA3AF]">{t('Hobby & D-Niveau', 'Hobby & level D')}</div>
                <div className="mt-0.5 text-sm font-extrabold text-[#F4ECC2]">
                  {t('unterste Liga', 'lowest league')}
                </div>
              </div>
              <div className="rounded-xl border border-[#2B2F37] bg-[#060708] p-2.5">
                <div className="text-xs text-[#9CA3AF]">{t('A, B und C-Niveau', 'Levels A, B and C')}</div>
                <div className="mt-0.5 text-sm font-extrabold text-[#F4ECC2]">{t('Liga 2', 'League 2')}</div>
              </div>
            </div>
            <div className="mb-3 ml-4">
              <Hint iconName="trophy" warm>
                <b>{t('Liga 1 muss immer erkämpft werden.', 'League 1 always has to be earned.')}</b>{' '}
                {t(
                  'Gute Spieler werden wenn möglich automatisch direkt in Liga 2 eingeteilt.',
                  'Strong players are placed directly in League 2 where possible.',
                )}
              </Hint>
            </div>
            <Point last>
              {t(
                'Wer nach einer Pause oder Sperre zurückkommt, startet wenn möglich in seiner letzten Liga, sonst nach Level.',
                'After a pause or block, you start in your last league where possible, otherwise by level.',
              )}
            </Point>
          </Section>
        </div>
      </div>
    </div>
  );
}
