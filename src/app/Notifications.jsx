import { useState } from 'react';
import { Bell, Info } from 'lucide-react';
import { CloseButton, CloseIcon } from '../components/CloseButton';
import { InstallGuide } from './InstallHint';
import { currentInstallGuide } from './appInstall';
import { rowClass } from './ListRow';
import { Notice } from './ui';

const HOW_MANY = 'Höchstens etwa 10 im Monat.';

/** Zeile in „Meine Spiele“, nur in der installierten App und solange nicht eingeschaltet. */
export function NotificationHint({ notifications, onMessage }) {
  if (!notifications.showHint) return null;
  const turnOn = async () => {
    try {
      if (await notifications.change(true))
        onMessage({ tone: 'success', text: 'Benachrichtigungen sind eingeschaltet' });
    } catch (error) {
      onMessage({ tone: 'error', text: error.message });
    }
  };
  return (
    <div className="flex items-center gap-2.5 rounded-2xl border border-[#24272D] bg-[#181A1E] py-3 pr-1 pl-3.5">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#2C1912] text-[#DE754B]">
        <Bell aria-hidden="true" className="h-5 w-5" />
      </span>
      <div className="min-w-0 flex-1">
        <b className="block text-sm text-[#F3F4F6]">Benachrichtigungen</b>
        <span className="block text-xs text-[#9CA3AF]">Resultate und Gegner, höchstens etwa 10 im Monat</span>
      </div>
      <button
        type="button"
        onClick={turnOn}
        disabled={notifications.busy}
        className="shrink-0 rounded-xl bg-[#DE754B] px-2.5 py-2 text-xs font-black whitespace-nowrap text-[#060708] hover:bg-[#E8875F] disabled:opacity-60"
      >
        Einschalten
      </button>
      <button
        type="button"
        onClick={notifications.dismissHint}
        aria-label="Hinweis ausblenden"
        className="h-10 w-9 shrink-0 text-sm font-bold text-[#8E95A2]"
      >
        <CloseIcon className="mx-auto h-4 w-4" />
      </button>
    </div>
  );
}

/** Text im Info-Fenster. */
export function notificationText(state, isAdmin = false) {
  if (state === 'install') return 'Am iPhone geht das nur mit der App auf dem Home-Bildschirm.';
  if (state === 'unsupported') return 'Dieser Browser kann keine Benachrichtigungen empfangen.';
  if (state === 'blocked')
    return 'Auf diesem Gerät gesperrt. Erlaube sie in den Einstellungen des Handys oder Browsers.';
  const text = `Resultate, Forfaits und neue Gegner. ${HOW_MANY} Gilt für dieses Gerät.`;
  return isAdmin
    ? `${text} Als Admin erfährst du auch, wenn sich jemand registriert oder zwei sich nicht einig sind.`
    : text;
}

function NotificationInfo({ state, isAdmin, onClose }) {
  return (
    <div
      onClick={onClose}
      role="presentation"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-3 sm:items-center"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Benachrichtigungen"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl border border-[#3A3F49] bg-[#181A1E] px-4 pt-4 pb-5"
      >
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-sm font-black text-balance text-[#F4ECC2]">Push-Benachrichtigungen direkt aufs Handy</h2>
          <CloseButton onClick={onClose} />
        </div>
        <p className="mt-2 text-sm leading-relaxed text-[#C9CDD3]">{notificationText(state, isAdmin)}</p>
      </div>
    </div>
  );
}

/** Schalter im Profil. Alles Erklärende steht hinter dem Info-Zeichen, damit das Profil ruhig bleibt. */
export function NotificationSetting({ notifications, isAdmin }) {
  const { state, on, known, busy, change } = notifications;
  const [error, setError] = useState('');
  const [showGuide, setShowGuide] = useState(false);
  const [showInfo, setShowInfo] = useState(false);
  if (state === 'off') return null;

  const toggle = async () => {
    setError('');
    try {
      await change(!on);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="mt-3">
      <div className="rounded-xl border border-[#24272D] bg-[#0C0D10]">
        <div className={rowClass}>
          <span className="font-bold text-[#F4ECC2]">Benachrichtigungen</span>
          <button
            type="button"
            aria-label="Info zu den Benachrichtigungen"
            onClick={() => setShowInfo(true)}
            className="-ml-3 flex h-11 w-10 shrink-0 items-center justify-center text-[#8E95A2] hover:text-[#F4ECC2]"
          >
            <Info aria-hidden="true" className="h-4 w-4" />
          </button>
          {state === 'install' && (
            <button
              type="button"
              onClick={() => setShowGuide(true)}
              className="ml-auto rounded-xl bg-[#DE754B] px-2.5 py-2 text-xs font-black whitespace-nowrap text-[#060708] hover:bg-[#E8875F]"
            >
              So geht’s
            </button>
          )}
          {state === 'ready' && (
            <button
              type="button"
              role="switch"
              aria-checked={on}
              aria-label="Benachrichtigungen"
              disabled={busy || !known}
              onClick={toggle}
              className={`relative ml-auto h-7 w-12 shrink-0 rounded-full transition disabled:opacity-60 ${on ? 'bg-[#DE754B]' : 'bg-[#3A3E47]'}`}
            >
              <span
                className={`absolute top-1 left-1 h-5 w-5 rounded-full bg-white transition-transform ${on ? 'translate-x-5' : ''}`}
              />
            </button>
          )}
          {(state === 'blocked' || state === 'unsupported') && (
            <button type="button" onClick={() => setShowInfo(true)} className="ml-auto h-11 text-[#8E95A2]">
              {state === 'blocked' ? 'gesperrt' : 'nicht möglich'}
            </button>
          )}
        </div>
      </div>
      {error && (
        <div className="mt-2">
          <Notice tone="error">{error}</Notice>
        </div>
      )}
      {showInfo && <NotificationInfo state={state} isAdmin={isAdmin} onClose={() => setShowInfo(false)} />}
      {showGuide && <InstallGuide guide={currentInstallGuide()} onClose={() => setShowGuide(false)} />}
    </div>
  );
}
