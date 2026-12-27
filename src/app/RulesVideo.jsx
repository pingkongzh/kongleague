// „Video ansehen“ in den Ligaregeln: Das Video öffnet sich gross und wird erst beim Antippen geladen (je rund 3 MB).
// Neue Fassung: einfach die Datei in assets/ ersetzen.

import { useEffect, useState } from 'react';
import { CloseButton } from '../components/CloseButton';
import videoGerman from './assets/regeln-deutsch.mp4';
import videoEnglish from './assets/regeln-english.mp4';

function VideoPlayer({ src, label, closeLabel, onClose }) {
  // Escape schliesst nur das Video, nicht auch die Regeln dahinter
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      onClose();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={label}
      className="fixed inset-0 z-[60] flex flex-col bg-[#060708] pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]"
    >
      <div className="flex flex-none justify-end p-3">
        <CloseButton onClick={onClose} label={closeLabel} />
      </div>
      <video src={src} autoPlay playsInline controls className="min-h-0 w-full flex-1 object-contain" />
    </div>
  );
}

export function RulesVideo({ language, t }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex w-full items-center gap-3 rounded-2xl border border-[#23262D] bg-[#14161A] px-4 py-3 text-left hover:border-[#DE754B]/50"
      >
        <span className="grid h-9 w-9 flex-none place-items-center rounded-full bg-[#DE754B]">
          <svg viewBox="0 0 34 38" className="ml-0.5 w-[15px]" aria-hidden="true">
            <path d="M5 3v32l27-16z" fill="#060708" stroke="#060708" strokeWidth="3" strokeLinejoin="round" />
          </svg>
        </span>
        <span className="flex-1 text-[15px] font-bold text-[#F4ECC2]">{t('Video ansehen', 'Watch the video')}</span>
        <span className="text-xs text-[#9CA3AF]">{t('gut 1 Minute', 'just over 1 minute')}</span>
      </button>
      {open && (
        <VideoPlayer
          src={language === 'en' ? videoEnglish : videoGerman}
          label={t('Video: So funktioniert die Liga', 'Video: how the league works')}
          closeLabel={t('Schliessen', 'Close')}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
