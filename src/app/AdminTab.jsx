import { useState } from 'react';
import { adminUpdateProfile, startFirstMonth } from '../backend/actions';
import { resetPin } from '../backend/auth';
import { WhatsAppActionButton } from '../components/WhatsApp';
import { formatPhone, toE164 } from '../lib/phone';
import { Button, Card, Notice, TextInput } from './ui';

function MemberRow({ player, isMe, onChanged, onMessage }) {
  const [editingPhone, setEditingPhone] = useState(false);
  const [phone, setPhone] = useState(player.phone);
  const [tempPin, setTempPin] = useState('');
  const [busy, setBusy] = useState(false);

  const run = async (action, success) => {
    setBusy(true);
    try {
      await action();
      if (success) onMessage({ tone: 'success', text: success });
      onChanged();
    } catch (error) {
      onMessage({ tone: 'error', text: error.message });
    } finally {
      setBusy(false);
    }
  };

  const doReset = () =>
    run(async () => {
      const result = await resetPin(player.id);
      setTempPin(result.temporaryPin);
    });

  const savePhone = () => {
    const normalized = toE164(phone);
    if (!normalized) {
      onMessage({ tone: 'error', text: 'Ungültige Telefonnummer' });
      return;
    }
    run(async () => {
      await adminUpdateProfile(player.id, { phone: normalized });
      setEditingPhone(false);
    }, `Nummer von ${player.nickname} geändert`);
  };

  return (
    <li className="space-y-2 py-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="truncate text-sm font-bold text-[#F3F4F6]">
            {player.nickname}
            {player.role === 'admin' && (
              <span className="ml-2 rounded bg-[#DE754B]/20 px-1.5 py-0.5 text-[10px] font-black text-[#DE754B]">
                Admin
              </span>
            )}
            {player.status === 'paused' && (
              <span className="ml-2 rounded bg-[#202329] px-1.5 py-0.5 text-[10px] font-bold text-[#9CA3AF]">
                pausiert
              </span>
            )}
          </div>
          <div className="text-[11px] text-[#8E95A2]">
            {formatPhone(player.phone)} · {player.sttClass}
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <Button variant="secondary" className="px-2.5 py-1.5 text-[11px]" disabled={busy} onClick={doReset}>
            PIN zurücksetzen
          </Button>
          <Button
            variant="secondary"
            className="px-2.5 py-1.5 text-[11px]"
            disabled={busy}
            onClick={() => setEditingPhone((v) => !v)}
          >
            Nummer
          </Button>
          {!isMe && (
            <Button
              variant="secondary"
              className="px-2.5 py-1.5 text-[11px]"
              disabled={busy}
              onClick={() =>
                run(
                  () => adminUpdateProfile(player.id, { role: player.role === 'admin' ? 'player' : 'admin' }),
                  player.role === 'admin'
                    ? `${player.nickname} ist kein Admin mehr`
                    : `${player.nickname} ist jetzt Admin`
                )
              }
            >
              {player.role === 'admin' ? 'Admin entfernen' : 'Zum Admin machen'}
            </Button>
          )}
        </div>
      </div>

      {editingPhone && (
        <div className="flex gap-2">
          <TextInput type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
          <Button disabled={busy} onClick={savePhone}>
            OK
          </Button>
        </div>
      )}

      {tempPin && (
        <Notice tone="success">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>
              Temporärer PIN für {player.nickname}: <strong className="text-base tracking-widest">{tempPin}</strong>
              <br />
              Beim nächsten Anmelden muss {player.nickname} einen eigenen PIN wählen.
            </span>
            <WhatsAppActionButton
              phone={player.phone}
              message={`Hoi ${player.nickname}, dein temporärer PIN für die PINGKONG LEAGUE ist ${tempPin}. Beim Anmelden wählst du gleich einen neuen.`}
              label="Senden"
            />
          </div>
        </Notice>
      )}
    </li>
  );
}

export function AdminTab({ me, players, season, onChanged }) {
  const [message, setMessage] = useState({ tone: '', text: '' });
  const [busy, setBusy] = useState(false);
  const activeCount = players.filter((p) => p.status === 'active').length;

  const start = async () => {
    setBusy(true);
    setMessage({ tone: '', text: '' });
    try {
      const result = await startFirstMonth(players);
      setMessage({
        tone: 'success',
        text: `Startmonat angelegt: ${result.playerCount} Spieler in ${result.leagueCount} Ligen`,
      });
      onChanged();
    } catch (error) {
      setMessage({ tone: 'error', text: error.message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      {message.text && <Notice tone={message.tone}>{message.text}</Notice>}

      {!season && (
        <Card className="space-y-2">
          <div className="text-xs font-black tracking-wide text-[#DE754B] uppercase">Startmonat</div>
          <p className="text-xs text-[#E5E7EB]">
            Noch läuft kein Liga-Monat. Hier verteilst du alle {activeCount} angemeldeten Mitglieder nach
            Klassierung auf Ligen zu 3–5 Spielern und erstellst den Spielplan für diesen Monat.
          </p>
          <p className="text-[11px] text-[#8E95A2]">
            Übergangslösung zum Testen: Ab Phase 5 läuft der Monatswechsel automatisch auf dem Server.
          </p>
          <Button onClick={start} disabled={busy || activeCount < 3}>
            Startmonat anlegen
          </Button>
        </Card>
      )}

      <Card>
        <div className="text-xs font-black tracking-wide text-[#DE754B] uppercase">
          Mitglieder ({players.length})
        </div>
        <ul className="divide-y divide-[#24272D]">
          {players.map((p) => (
            <MemberRow
              key={p.id}
              player={p}
              isMe={p.id === me.id}
              onChanged={onChanged}
              onMessage={setMessage}
            />
          ))}
        </ul>
      </Card>
    </div>
  );
}
