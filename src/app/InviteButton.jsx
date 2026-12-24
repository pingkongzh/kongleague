import { useEffect, useState } from 'react';
import { WhatsAppIcon } from '../components/WhatsApp';
import { buildWhatsAppLink } from '../lib/whatsapp';
import { useHoldUpdate } from './appUpdate';
import { inviteText, loadInviteCode, saveInviteCode } from './invite';
import { TextInput } from './ui';

const primary =
  'flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#DE754B] text-sm font-black text-[#060708] hover:bg-[#E8875F]';

/** Fragt einmal nach dem Club-Code für die Einladung. `linkFor(code)` ist der WhatsApp-Link mit fertigem Text. */
function CodeDialog({ initialCode, linkFor, onUse, onClose }) {
  const [code, setCode] = useState(initialCode);
  const trimmed = code.trim();
  useHoldUpdate(true);
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const link = (value, className, children) => (
    <a
      href={linkFor(value)}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => onUse(value)}
      className={className}
    >
      {children}
    </a>
  );

  return (
    <div onClick={onClose} className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="invite-code-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-2xl border border-[#3A3F49] bg-[#181A1E] p-5 shadow-2xl"
      >
        <h3 id="invite-code-title" className="text-lg font-black text-[#F3F4F6]">
          Club-Code mitschicken?
        </h3>
        <p id="invite-code-text" className="mt-2 mb-3 text-sm leading-relaxed text-[#C9CDD5]">
          Tippe ihn einmal ein, dann steht er in jeder Einladung. Er bleibt nur auf diesem Gerät gespeichert.
        </p>
        <TextInput
          aria-label="Club-Code"
          aria-describedby="invite-code-text"
          placeholder="Club-Code"
          autoFocus
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          maxLength={40}
          value={code}
          onChange={(e) => setCode(e.target.value)}
        />
        <div className="mt-4 space-y-2">
          {trimmed ? (
            link(
              trimmed,
              primary,
              <>
                <WhatsAppIcon className="h-4 w-4" />
                Weiter zu WhatsApp
              </>,
            )
          ) : (
            <button type="button" disabled className={`${primary} opacity-50`}>
              <WhatsAppIcon className="h-4 w-4" />
              Weiter zu WhatsApp
            </button>
          )}
          {link(
            '',
            'flex h-11 w-full items-center justify-center rounded-xl bg-[#14161A] text-sm font-black text-[#F4ECC2] ring-1 ring-[#2B2F37] hover:ring-[#DE754B]',
            'Ohne Code einladen',
          )}
        </div>
      </div>
    </div>
  );
}

/** Öffnet WhatsApp mit dem fertigen Einladungstext; dort wählt man selbst, wem man ihn schickt. */
export function InviteButton({ registered, season, nextMonth }) {
  const [clubCode, setClubCode] = useState(loadInviteCode);
  const [asking, setAsking] = useState(false);
  const linkFor = (code) => buildWhatsAppLink('', inviteText({ registered, season, nextMonth, clubCode: code }));
  const className =
    'flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#24272D] text-sm font-bold text-[#DE754B] hover:border-[#DE754B]';
  const label = (
    <>
      <WhatsAppIcon className="h-4 w-4" />
      Leute einladen
    </>
  );

  return (
    <div>
      {clubCode ? (
        <a href={linkFor(clubCode)} target="_blank" rel="noopener noreferrer" className={className}>
          {label}
        </a>
      ) : (
        <button type="button" onClick={() => setAsking(true)} className={className}>
          {label}
        </button>
      )}
      {clubCode && (
        <p className="mt-1 text-center text-xs text-[#8E95A2]">
          Mit Club-Code{' '}
          <button
            type="button"
            onClick={() => setAsking(true)}
            className="px-1 py-2 font-bold text-[#C9CDD3] underline underline-offset-2"
          >
            Ändern
          </button>
        </p>
      )}
      {asking && (
        <CodeDialog
          initialCode={clubCode}
          linkFor={linkFor}
          onUse={(code) => {
            saveInviteCode(code);
            setClubCode(code);
            setAsking(false);
          }}
          onClose={() => setAsking(false)}
        />
      )}
    </div>
  );
}
