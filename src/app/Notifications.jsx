import { useState } from 'react';
import { Bell } from 'lucide-react';
import { CloseIcon } from '../components/CloseButton';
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

/** Text unter dem Schalter. */
export function notificationText(state) {
  if (state === 'install') return 'Am iPhone geht das nur mit der App auf dem Home-Bildschirm.';
  if (state === 'unsupported') return 'Dieser Browser kann keine Benachrichtigungen empfangen.';
  if (state === 'blocked')
    return 'Auf diesem Gerät gesperrt. Erlaube sie in den Einstellungen des Handys oder Browsers.';
  return `Resultate, Forfaits und neue Gegner. ${HOW_MANY} Gilt für dieses Gerät.`;
}

/** Schalter im Profil. */
export function NotificationSetting({ notifications }) {
  const { state, on, known, busy, change } = notifications;
  const [error, setError] = useState('');
  const [showGuide, setShowGuide] = useState(false);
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
            <span className="ml-auto text-[#8E95A2]">{state === 'blocked' ? 'gesperrt' : 'nicht möglich'}</span>
          )}
        </div>
      </div>
      <p className="mt-2 px-1 text-xs text-[#8E95A2]">{notificationText(state)}</p>
      {error && (
        <div className="mt-2">
          <Notice tone="error">{error}</Notice>
        </div>
      )}
      {showGuide && <InstallGuide guide={currentInstallGuide()} onClose={() => setShowGuide(false)} />}
    </div>
  );
}
