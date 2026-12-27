import { useState } from 'react';
import { changePin } from '../backend/auth';
import { useHoldUpdate } from './appUpdate';
import { Button, Label, Notice, PinInput } from './ui';

/** Neuen PIN wählen, z. B. nach einem Reset durch einen Admin. */
export function ChangePinForm({ userId, onDone, onCancel, submitLabel = 'PIN speichern' }) {
  const [pin, setPin] = useState('');
  const [repeat, setRepeat] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  useHoldUpdate(Boolean(pin || repeat || busy));

  const submit = async (e) => {
    e.preventDefault();
    if (pin !== repeat) {
      setMessage('Die beiden PINs stimmen nicht überein');
      return;
    }
    setBusy(true);
    setMessage('');
    try {
      await changePin(userId, pin);
      onDone?.();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-1">
          <Label htmlFor="new-pin">Neuer PIN (6-stellig)</Label>
          <PinInput id="new-pin" autoComplete="new-password" value={pin} onChange={setPin} required />
        </div>
        <div className="space-y-1">
          <Label htmlFor="new-pin2">Wiederholen</Label>
          <PinInput id="new-pin2" autoComplete="new-password" value={repeat} onChange={setRepeat} required />
        </div>
      </div>
      {message && <Notice tone="error">{message}</Notice>}
      <div className="flex gap-2">
        {onCancel && (
          <Button variant="secondary" className="flex-1" onClick={onCancel}>
            Abbrechen
          </Button>
        )}
        <Button type="submit" className="flex-1" disabled={busy || pin.length !== 6 || repeat.length !== 6}>
          {busy ? 'Speichern …' : submitLabel}
        </Button>
      </div>
    </form>
  );
}
