import { useState } from 'react';
import { changePin } from '../backend/auth';
import { useHoldUpdate } from './appUpdate';
import { Button, NewPinInput, Notice } from './ui';

/** Neuen PIN wählen, z. B. nach einem Reset durch einen Admin. */
export function ChangePinForm({ userId, onDone, onCancel, submitLabel = 'PIN speichern' }) {
  const [pin, setPin] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  useHoldUpdate(true); // solange das Formular offen ist, nicht neu laden

  const submit = async (e) => {
    e.preventDefault();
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
      <NewPinInput id="new-pin" value={pin} onChange={setPin} />
      {message && <Notice tone="error">{message}</Notice>}
      <div className="flex gap-2">
        {onCancel && (
          <Button variant="secondary" className="flex-1" onClick={onCancel}>
            Abbrechen
          </Button>
        )}
        <Button type="submit" className="flex-1" disabled={busy || pin.length !== 6}>
          {busy ? 'Speichern …' : submitLabel}
        </Button>
      </div>
    </form>
  );
}
