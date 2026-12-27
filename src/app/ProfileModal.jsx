import { useState } from 'react';
import { ChevronRight, Lock } from 'lucide-react';
import { updateOwnProfile } from '../backend/actions';
import { logout } from '../backend/auth';
import { formatPhone } from '../lib/phone';
import { CloseButton } from '../components/CloseButton';
import { AvatarPicker } from './AvatarPicker';
import { ChangePinForm } from './ChangePinForm';
import { Button, Notice, TextInput } from './ui';

const rowClass = 'flex h-13 w-full items-center gap-2 px-3 text-left text-sm min-[360px]:gap-3 min-[360px]:px-4';

/** Zeile zum Antippen: öffnet das Bearbeiten an derselben Stelle. */
function EditRow({ label, value, onClick }) {
  return (
    <button type="button" onClick={onClick} className={rowClass}>
      <span className="font-bold text-[#F4ECC2]">{label}</span>
      <span className="ml-auto truncate text-[#F3F4F6]">{value}</span>
      <ChevronRight aria-hidden="true" className="h-4 w-4 shrink-0 text-[#DE754B]" strokeWidth={2.5} />
    </button>
  );
}

/** Zeile, die nur ein Club-Admin ändern kann. */
function LockedRow({ label, value }) {
  return (
    <div className={`${rowClass} text-[#8E95A2]`}>
      <span className="font-bold">{label}</span>
      <span className="ml-auto whitespace-nowrap">{value}</span>
      <Lock aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-[#6B7280]" />
    </div>
  );
}

function NicknameForm({ me, onDone, onCancel }) {
  const [displayName, setDisplayName] = useState(me.displayName);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const name = displayName.trim();

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await updateOwnProfile(me.id, { displayName: name });
      onDone();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <form onSubmit={save} className="space-y-3 p-4">
      <label htmlFor="p-name" className="block text-sm font-bold text-[#F4ECC2]">
        Nickname
      </label>
      <TextInput
        id="p-name"
        autoFocus
        maxLength={40}
        value={displayName}
        onChange={(e) => setDisplayName(e.target.value)}
      />
      {error && <Notice tone="error">{error}</Notice>}
      <div className="flex gap-2">
        <Button variant="secondary" className="flex-1" onClick={onCancel}>
          Abbrechen
        </Button>
        <Button type="submit" className="flex-1" disabled={busy || name.length < 2 || name === me.displayName}>
          {busy ? 'Speichern …' : 'Speichern'}
        </Button>
      </div>
    </form>
  );
}

export function ProfileModal({ me, leagueName, onClose, onSaved, onOpenCard }) {
  const [editing, setEditing] = useState(null); // 'name' | 'pin' | null
  const [saved, setSaved] = useState('');

  const edit = (field) => {
    setSaved('');
    setEditing(field);
  };
  const done = (text) => {
    setEditing(null);
    setSaved(text);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-3 sm:items-center">
      <div className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-2xl border border-[#DE754B]/45 bg-[#181A1E] px-4 pt-4 pb-2">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-black text-[#F4ECC2]">Mein Profil</h2>
          <CloseButton onClick={onClose} />
        </div>

        <div className="mt-1 mb-4 flex flex-col items-center">
          <AvatarPicker
            compact
            me={me}
            label={me.avatarUrl ? 'Bild ändern' : 'Bild hochladen'}
            onDone={() => {
              setSaved('Profilbild gespeichert');
              onSaved();
            }}
          />
          <div className="mt-3 max-w-full truncate text-xl font-black text-[#F3F4F6]">{me.nickname}</div>
          <button
            type="button"
            onClick={onOpenCard}
            className="mt-4 flex h-14 w-full items-center gap-2 rounded-xl border border-[#DE754B]/60 bg-[#2C1912] px-3 text-left text-sm min-[360px]:gap-3 min-[360px]:px-4 hover:border-[#DE754B]"
          >
            <span className="font-black whitespace-nowrap text-[#F4ECC2]">Meine Player Card</span>
            <span className="ml-auto truncate font-bold text-[#DE754B]">
              {[leagueName, me.sttClass].filter(Boolean).join(' · ')}
            </span>
            <ChevronRight aria-hidden="true" className="h-5 w-5 shrink-0 text-[#DE754B]" strokeWidth={2.5} />
          </button>
        </div>

        {saved && (
          <div className="mb-3">
            <Notice tone="success">{saved}</Notice>
          </div>
        )}

        <div className="divide-y divide-[#24272D] rounded-xl border border-[#24272D] bg-[#0C0D10]">
          {editing === 'name' ? (
            <NicknameForm
              me={me}
              onCancel={() => setEditing(null)}
              onDone={() => {
                done('Nickname gespeichert');
                onSaved();
              }}
            />
          ) : (
            <EditRow label="Nickname" value={me.nickname} onClick={() => edit('name')} />
          )}
          {editing === 'pin' ? (
            <div className="p-4">
              <ChangePinForm
                userId={me.id}
                submitLabel="Speichern"
                onCancel={() => setEditing(null)}
                onDone={() => done('Neuer PIN gespeichert')}
              />
            </div>
          ) : (
            <EditRow label="PIN" value="ändern" onClick={() => edit('pin')} />
          )}
          <LockedRow label="WhatsApp" value={formatPhone(me.phone)} />
          <LockedRow label="Level" value={me.sttClass} />
        </div>
        <p className="mt-2 px-1 text-xs text-[#8E95A2]">Nummer und Level ändert ein Club-Admin.</p>

        <button
          type="button"
          onClick={logout}
          className="mt-2 h-11 w-full text-sm font-bold text-[#8E95A2] hover:text-[#F4ECC2]"
        >
          Abmelden
        </button>
      </div>
    </div>
  );
}
