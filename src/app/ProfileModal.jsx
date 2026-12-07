import { useState } from 'react';
import { updateOwnProfile } from '../backend/actions';
import { logout } from '../backend/auth';
import { STT_LEVEL_OPTIONS } from '../lib/constants';
import { formatPhone } from '../lib/phone';
import { AvatarPicker } from './AvatarPicker';
import { ChangePinForm } from './ChangePinForm';
import { Button, Label, Notice, Select, TextInput } from './ui';

export function ProfileModal({ me, onClose, onSaved }) {
  const [displayName, setDisplayName] = useState(me.displayName);
  const [sttClass, setSttClass] = useState(me.sttClass);
  const [showPin, setShowPin] = useState(false);
  const [message, setMessage] = useState({ tone: '', text: '' });
  const [busy, setBusy] = useState(false);

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await updateOwnProfile(me.id, { displayName: displayName.trim(), sttClass });
      setMessage({ tone: 'success', text: 'Profil gespeichert' });
      onSaved();
    } catch (error) {
      setMessage({ tone: 'error', text: error.message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-3 sm:items-center">
      <div className="max-h-[90vh] w-full max-w-md space-y-4 overflow-y-auto rounded-2xl border border-[#DE754B]/45 bg-[#181A1E] p-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-black text-[#F4ECC2]">Mein Profil</h2>
          <button type="button" onClick={onClose} className="text-[#8E95A2]" aria-label="Schliessen">
            ✕
          </button>
        </div>

        <AvatarPicker
          me={me}
          label={me.avatarUrl ? 'Bild ändern' : 'Bild hochladen'}
          onDone={() => {
            setMessage({ tone: 'success', text: 'Profilbild gespeichert' });
            onSaved();
          }}
        />

        <form onSubmit={save} className="space-y-3">
          <Label htmlFor="p-name">Nickname</Label>
          <TextInput id="p-name" maxLength={40} value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
          <Label htmlFor="p-stt">Dein Level</Label>
          <Select id="p-stt" value={sttClass} onChange={(e) => setSttClass(e.target.value)}>
            {STT_LEVEL_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </Select>
          <div className="text-xs text-[#8E95A2]">
            WhatsApp-Nummer: <span className="text-[#F3F4F6]">{formatPhone(me.phone)}</span>
            <br />
            Die Nummer ist dein Login. Ändern kann sie ein Club-Admin.
          </div>
          {message.text && <Notice tone={message.tone}>{message.text}</Notice>}
          <Button type="submit" className="w-full" disabled={busy || displayName.trim().length < 2}>
            Speichern
          </Button>
        </form>

        <div className="space-y-2 border-t border-[#24272D] pt-3">
          {showPin ? (
            <ChangePinForm
              userId={me.id}
              onDone={() => {
                setShowPin(false);
                setMessage({ tone: 'success', text: 'Neuer PIN gespeichert' });
              }}
            />
          ) : (
            <Button variant="secondary" className="w-full" onClick={() => setShowPin(true)}>
              PIN ändern
            </Button>
          )}
          <Button variant="danger" className="w-full" onClick={logout}>
            Abmelden
          </Button>
        </div>
      </div>
    </div>
  );
}
