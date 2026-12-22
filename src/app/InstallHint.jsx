import { useEffect, useState } from 'react';
import { useInstallHint } from './appInstall';
import { useHoldUpdate } from './appUpdate';

const icon = (paths) => (
  <svg
    width="22"
    height="22"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    {paths}
  </svg>
);
const SHARE = icon(<path d="M12 3v12M8 7l4-4 4 4M7 11H5v10h14V11h-2" />);
const PLUS = icon(
  <>
    <rect x="4" y="4" width="16" height="16" rx="3" />
    <path d="M12 8v8M8 12h8" />
  </>,
);
const DOTS = <span className="text-base leading-none font-black tracking-tight">•••</span>;
const DOTS_UPRIGHT = <span className="text-xl leading-none font-black">⋮</span>;
const APP = <img src="/icons/icon-192.png" alt="" className="h-7 w-7 rounded-lg" />;

const TO_HOME = { icon: PLUS, title: '„Zum Home-Bildschirm“ wählen', text: 'Eventuell etwas nach unten scrollen.' };
const add = (text) => ({ icon: APP, title: '„Hinzufügen“ tippen', text });
const WEB_APP = 'Falls „Als Web-App öffnen“ erscheint: eingeschaltet lassen.';

const GUIDES = {
  iphoneSafari: [
    { icon: DOTS, title: 'Auf ••• tippen, dann „Teilen“', text: 'Neben der Adresse.' },
    TO_HOME,
    add('„Als Web-App öffnen“ eingeschaltet lassen.'),
  ],
  iphoneSafariOld: [
    { icon: SHARE, title: 'Auf „Teilen“ tippen', text: 'Unten in der Leiste von Safari.' },
    TO_HOME,
    add('Oben rechts.'),
  ],
  iphoneChrome: [{ icon: SHARE, title: 'Auf „Teilen“ tippen', text: 'Neben der Adresse.' }, TO_HOME, add(WEB_APP)],
  iphoneOther: [
    { icon: SHARE, title: 'Auf „Teilen“ tippen', text: 'Neben der Adresse oder im Menü.' },
    TO_HOME,
    add(WEB_APP),
  ],
  android: [
    { icon: DOTS_UPRIGHT, title: 'Menü des Browsers öffnen', text: 'Meist drei Punkte neben der Adresse.' },
    { icon: PLUS, title: '„Zum Startbildschirm“ wählen', text: 'Heisst je nach Handy auch „App installieren“.' },
    { icon: APP, title: '„Installieren“ tippen', text: 'Oder „Hinzufügen“.' },
  ],
};

/** Anleitung in 3 Schritten, passend zum Browser. */
function InstallGuide({ guide, beforeLogin, onClose }) {
  useHoldUpdate(true);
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
      className="fixed inset-0 z-50 m-0 flex items-end justify-center bg-black/70"
      role="dialog"
      aria-modal="true"
      aria-label="Als App aufs Handy"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-h-full w-full max-w-md overflow-y-auto rounded-t-3xl border-t border-[#2B2F37] bg-[#121317] px-5 pt-5 pb-[calc(env(safe-area-inset-bottom)+1.5rem)]"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-black text-[#F4ECC2]">Als App aufs Handy</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Schliessen"
            className="h-11 w-11 rounded-full border border-[#2B2F37] bg-[#14161A] text-[#D1D5DB]"
          >
            ✕
          </button>
        </div>
        <ol className="mt-3 divide-y divide-[#24272D]">
          {GUIDES[guide].map((step, i) => (
            <li key={step.title} className="flex items-center gap-3 py-3.5">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#DE754B] text-sm font-black text-[#060708]">
                {i + 1}
              </span>
              <span className="min-w-0 flex-1">
                <b className="block text-[15px] text-[#F3F4F6]">{step.title}</b>
                <span className="block text-xs text-[#9CA3AF]">{step.text}</span>
              </span>
              <span
                aria-hidden="true"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#24272D] text-[#F4ECC2]"
              >
                {step.icon}
              </span>
            </li>
          ))}
        </ol>
        {/* Die App vom Home-Bildschirm teilt am iPhone die Anmeldung nicht mit dem Browser */}
        {guide !== 'android' && (
          <p className="mt-2 text-xs text-[#9CA3AF]">
            {beforeLogin
              ? 'Danach meldest du dich direkt in der App an.'
              : 'In der App meldest du dich dann einmal neu an.'}
          </p>
        )}
      </div>
    </div>
  );
}

/**
 * Schmale Zeile, nur am Handy im Browser (siehe appInstall.js). Schon auf der Anmeldeseite (`beforeLogin`), damit man
 * sich am iPhone nur einmal anmeldet, und über „Meine Spiele“ für alle, die bereits angemeldet sind.
 */
export function InstallHint({ beforeLogin = false }) {
  const { visible, guide, install, dismiss } = useInstallHint();
  const [open, setOpen] = useState(false);
  if (!visible) return null;
  return (
    <>
      <div className="flex items-center gap-2.5 rounded-2xl border border-[#24272D] bg-[#181A1E] py-3 pr-1 pl-3.5">
        <img src="/icons/icon-192.png" alt="" className="h-10 w-10 shrink-0 rounded-xl border border-[#2B2F37]" />
        <div className="min-w-0 flex-1">
          <b className="block text-sm text-[#F3F4F6]">Als App aufs Handy</b>
          <span className="block text-xs text-[#9CA3AF]">
            {beforeLogin ? 'Am besten gleich jetzt' : 'Startet ohne Browser'}
          </span>
        </div>
        <button
          type="button"
          onClick={install || (() => setOpen(true))}
          className="shrink-0 rounded-xl bg-[#DE754B] px-2.5 py-2 text-xs font-black whitespace-nowrap text-[#060708] hover:bg-[#E8875F]"
        >
          {install ? 'Installieren' : 'So geht’s'}
        </button>
        <button
          type="button"
          onClick={dismiss}
          aria-label="Hinweis ausblenden"
          className="h-10 w-9 shrink-0 text-sm font-bold text-[#8E95A2]"
        >
          ✕
        </button>
      </div>
      {open && <InstallGuide guide={guide} beforeLogin={beforeLogin} onClose={() => setOpen(false)} />}
    </>
  );
}
