import { useEffect, useRef, useState } from 'react';
import { Camera, LoaderCircle } from 'lucide-react';
import { uploadOwnAvatar } from '../backend/avatar';
import { PlayerAvatar } from '../components/PlayerAvatar';
import { ZoomableAvatar } from './AvatarZoom';
import { useHoldUpdate } from './appUpdate';
import { Button, Notice } from './ui';

/**
 * Profilbild wählen (Kamera oder Galerie), zuschneiden und hochladen.
 * `compact`: grosses Bild mit Kamera-Knopf am Rand statt eines Knopfs daneben.
 * `large`: grosser Kreis zum Antippen und ein breiter Knopf, für das erste Foto.
 */
export function AvatarPicker({ me, onDone, label = 'Bild auswählen', compact = false, large = false }) {
  const input = useRef(null);
  const [preview, setPreview] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  // Kamera und Galerie legen die App kurz in den Hintergrund: beim Zurückkehren nicht neu laden
  const [choosing, setChoosing] = useState(false);
  useHoldUpdate(choosing || busy);

  useEffect(() => {
    const el = input.current;
    const onCancel = () => setChoosing(false);
    el.addEventListener('cancel', onCancel);
    return () => el.removeEventListener('cancel', onCancel);
  }, []);

  const choose = () => {
    setChoosing(true);
    input.current?.click();
  };

  const pick = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    setChoosing(false);
    if (!file) return;
    setError('');
    setBusy(true);
    setPreview(URL.createObjectURL(file));
    try {
      await uploadOwnAvatar(me.id, file, me.avatarPath);
      onDone?.();
    } catch (err) {
      setError(err.message);
      setPreview(null);
    } finally {
      setBusy(false);
    }
  };

  const fileInput = <input ref={input} type="file" accept="image/*" className="hidden" onChange={pick} />;

  if (compact) {
    return (
      <div className="flex flex-col items-center gap-3">
        <div className="relative">
          <ZoomableAvatar
            player={preview ? { ...me, avatarUrl: preview } : me}
            sizeClass="h-24 w-24 text-3xl"
            showIcon={false}
          />
          {/* Tippfläche 44 px, sichtbar ist nur der kleinere Kreis */}
          <button
            type="button"
            onClick={choose}
            disabled={busy}
            aria-label={busy ? 'Bild wird hochgeladen' : label}
            className="absolute -right-2 -bottom-2 flex h-11 w-11 items-center justify-center rounded-full"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#DE754B] text-[#060708] ring-3 ring-[#181A1E]">
              {busy ? (
                <LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin" strokeWidth={2.5} />
              ) : (
                <Camera aria-hidden="true" className="h-4 w-4" strokeWidth={2.5} />
              )}
            </span>
          </button>
        </div>
        {fileInput}
        {error && <Notice tone="error">{error}</Notice>}
      </div>
    );
  }

  if (large) {
    return (
      <div className="space-y-6">
        <button
          type="button"
          onClick={choose}
          disabled={busy}
          aria-label={label}
          className="mx-auto flex h-32 w-32 items-center justify-center overflow-hidden rounded-full border-2 border-dashed border-[#DE754B] text-[#DE754B]"
        >
          {preview ? (
            <img src={preview} alt="Vorschau" className={`h-full w-full object-cover ${busy ? 'opacity-60' : ''}`} />
          ) : (
            <Camera aria-hidden="true" className="h-10 w-10" strokeWidth={1.8} />
          )}
        </button>
        {fileInput}
        {error && <Notice tone="error">{error}</Notice>}
        <Button className="w-full py-3.5 text-base" disabled={busy} onClick={choose}>
          {busy ? 'Hochladen …' : label}
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        {me.avatarUrl ? (
          <ZoomableAvatar player={preview ? { ...me, avatarUrl: preview } : me} ringClass="ring-[#181A1E]" />
        ) : preview ? (
          <img src={preview} alt="Vorschau" className="h-16 w-16 rounded-full object-cover ring-1 ring-[#DE754B]/55" />
        ) : (
          <PlayerAvatar player={me} sizeClass="h-16 w-16 text-lg" />
        )}
        <Button variant={me.avatarUrl ? 'secondary' : 'primary'} disabled={busy} onClick={choose}>
          {busy ? 'Hochladen …' : label}
        </Button>
        {fileInput}
      </div>
      {error && <Notice tone="error">{error}</Notice>}
    </div>
  );
}
