import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { CloseButton } from '../components/CloseButton';
import { PlayerAvatar } from '../components/PlayerAvatar';

/**
 * Rundes Profilbild mit Lupe, das sich per Tipp vergrössert. Ohne Foto bleiben die Initialen, ohne Tipp.
 * `showIcon={false}` lässt die Lupe weg, wenn an ihrer Stelle schon etwas anderes sitzt.
 */
export function ZoomableAvatar({ player, ringClass, sizeClass = 'h-16 w-16 text-lg', showIcon = true }) {
  const [zoom, setZoom] = useState(false);

  // Grossansicht mit eigenem Verlaufseintrag: die Zurück-Geste schliesst nur das Bild
  useEffect(() => {
    if (!zoom) return undefined;
    const onPop = () => setZoom(false);
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [zoom]);
  const openZoom = () => {
    window.history.pushState({ avatarZoom: true }, '');
    setZoom(true);
  };
  const closeZoom = () => {
    if (window.history.state?.avatarZoom) window.history.back();
    else setZoom(false);
  };

  const avatar = <PlayerAvatar player={player} sizeClass={sizeClass} />;
  if (!player.avatarUrl) return avatar;
  return (
    <>
      <button
        type="button"
        onClick={openZoom}
        aria-label={`Profilbild von ${player.nickname} gross anzeigen`}
        className="relative shrink-0 rounded-full"
      >
        {avatar}
        {showIcon && (
          <span
            className={`absolute -right-1 -bottom-1 flex h-6 w-6 items-center justify-center rounded-full bg-[#202329] text-[#F4ECC2] ring-2 ${ringClass}`}
          >
            <ZoomIcon className="h-3.5 w-3.5" />
          </span>
        )}
      </button>
      {zoom && createPortal(<AvatarZoom player={player} onClose={closeZoom} />, document.body)}
    </>
  );
}

/** Lupe am Profilbild: zeigt, dass es sich per Tipp vergrössern lässt. */
function ZoomIcon({ className }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="M15.5 15.5 21 21M10.5 8v5M8 10.5h5" />
    </svg>
  );
}

/** Profilbild gross über dem Inhalt (#14); schliesst per Tipp, ✕, Escape oder Zurück-Geste. */
function AvatarZoom({ player, onClose }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Profilbild von ${player.nickname}`}
      onClick={(e) => {
        e.stopPropagation();
        onClose();
      }}
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/90 p-4"
    >
      <img
        src={player.avatarUrl}
        alt={`Profilbild von ${player.nickname}`}
        className="aspect-square w-full max-w-[min(92vw,80dvh)] rounded-2xl object-cover shadow-2xl"
      />
      <CloseButton
        onClick={(e) => {
          e.stopPropagation();
          onClose();
        }}
        label="Grossansicht schliessen"
        className="absolute top-4 right-4"
      />
    </div>
  );
}
