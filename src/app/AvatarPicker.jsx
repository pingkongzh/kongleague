import { useEffect, useRef, useState } from 'react';
import { uploadOwnAvatar } from '../backend/avatar';
import { PlayerAvatar } from '../components/PlayerAvatar';
import { ZoomableAvatar } from './AvatarZoom';
import { useHoldUpdate } from './appUpdate';
import { Button, Notice } from './ui';

/** Profilbild wählen (Kamera oder Galerie), zuschneiden und hochladen. */
export function AvatarPicker({ me, onDone, label = 'Bild auswählen' }) {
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
    } finally {
      setBusy(false);
    }
  };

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
        <input ref={input} type="file" accept="image/*" className="hidden" onChange={pick} />
      </div>
      {error && <Notice tone="error">{error}</Notice>}
    </div>
  );
}
