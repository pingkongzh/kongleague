import { useEffect, useRef, useState } from 'react';
import { adminUpdateProfile, setExcluded } from '../backend/actions';
import { resetPin } from '../backend/auth';
import { adminRemoveAvatar } from '../backend/avatar';
import { formatDay, lastOnlineText } from '../backend/memberActivity';
import { CloseButton } from '../components/CloseButton';
import { PlayerAvatar } from '../components/PlayerAvatar';
import { WhatsAppActionButton } from '../components/WhatsApp';
import { STT_LEVEL_OPTIONS } from '../lib/constants';
import { formatPhone, toE164 } from '../lib/phone';
import { ListRow, RowList } from './ListRow';
import { Button, Notice, Select, TextInput } from './ui';

/** Ein Feld an Ort und Stelle ändern. */
function FieldForm({ id, label, busy, canSave, onSave, onCancel, children }) {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSave();
      }}
      className="space-y-3 p-4"
    >
      <label htmlFor={id} className="block text-sm font-bold text-[#F4ECC2]">
        {label}
      </label>
      {children}
      <div className="flex gap-2">
        <Button variant="secondary" className="flex-1" onClick={onCancel}>
          Abbrechen
        </Button>
        <Button type="submit" className="flex-1" disabled={busy || !canSave}>
          {busy ? 'Speichern …' : 'Speichern'}
        </Button>
      </div>
    </form>
  );
}

/** Rückfrage an Ort und Stelle, bevor etwas passiert. */
function Confirm({ title, text, yes, busy, onYes, onCancel }) {
  const box = useRef(null);
  // Am unteren Rand des Fensters wären die Knöpfe sonst abgeschnitten
  useEffect(() => {
    box.current.scrollIntoView({ block: 'nearest' });
  }, []);
  return (
    <div ref={box} className="space-y-3 p-4">
      <div className="text-sm font-bold text-[#F4ECC2]">{title}</div>
      <p className="text-xs leading-relaxed text-[#9CA3AF]">{text}</p>
      <div className="flex gap-2">
        <Button variant="secondary" className="flex-1" onClick={onCancel}>
          Abbrechen
        </Button>
        <Button className="flex-1" disabled={busy} onClick={onYes}>
          {yes}
        </Button>
      </div>
    </div>
  );
}

function StatusSwitch({ player, status, busy, onSelect }) {
  const options = [
    { value: 'active', label: 'Dabei' },
    { value: 'paused', label: 'Pausiert' },
    { value: 'blocked', label: 'Gesperrt' },
  ];
  return (
    <div>
      <div className="flex gap-1 rounded-xl border border-[#24272D] bg-[#0C0D10] p-1" role="group" aria-label="Status">
        {options.map(({ value, label }) => {
          const selected = player.status === value;
          return (
            <button
              key={value}
              type="button"
              aria-pressed={selected}
              disabled={busy || selected}
              onClick={() => onSelect(value, label)}
              className={`flex-1 rounded-lg py-2.5 text-xs font-bold transition ${
                selected ? 'bg-[#DE754B] text-[#060708]' : 'text-[#9CA3AF] hover:text-[#F4ECC2]'
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>
      {status === 'neu' && (
        <p className="mt-1.5 px-1 text-xs text-[#8E95A2]">
          Neu: noch in keiner Liga, beim nächsten Monatsstart nach Level eingeteilt.
        </p>
      )}
    </div>
  );
}

/** Fenster zu einem Mitglied, aufgebaut wie „Mein Profil“. Alles, was ein Admin ändern kann. */
export function MemberSheet({ player, status, lastOnline, isMe, onClose, onChanged, onSelectMember }) {
  const [editing, setEditing] = useState(null); // 'name' | 'phone' | 'level' | 'pin' | 'photo' | 'role' | 'exclude'
  const [value, setValue] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState({ tone: '', text: '' });
  const [tempPin, setTempPin] = useState('');
  const excluded = player.status === 'excluded';
  const isAdmin = player.role === 'admin';
  const name = player.nickname;

  const edit = (field, start = '') => {
    setMessage({ tone: '', text: '' });
    setValue(start);
    setEditing(field);
  };
  const cancel = () => edit(null);

  const run = async (action, success) => {
    setBusy(true);
    setMessage({ tone: '', text: '' });
    try {
      await action();
      setEditing(null);
      if (success) setMessage({ tone: 'info', text: success });
      onChanged();
    } catch (error) {
      setMessage({ tone: 'error', text: error.message });
    } finally {
      setBusy(false);
    }
  };
  const update = (changes, success) => run(() => adminUpdateProfile(player.id, changes), success);

  const savePhone = () => {
    const phone = toE164(value);
    if (phone) update({ phone }, 'Nummer geändert');
    else setMessage({ tone: 'error', text: 'Ungültige Telefonnummer' });
  };
  const doResetPin = () =>
    run(async () => {
      const result = await resetPin(player.id);
      setTempPin(result.temporaryPin);
    });

  const form = { busy, onCancel: cancel };
  const text = value.trim();

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-3 sm:items-center">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={name}
        className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-2xl border border-[#DE754B]/45 bg-[#181A1E] px-4 pt-4 pb-2"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-black text-[#F4ECC2]">Mitglied</h2>
          <CloseButton onClick={onClose} />
        </div>

        <div className="mb-4 flex flex-col items-center text-center">
          <PlayerAvatar player={player} sizeClass="h-20 w-20 text-2xl" />
          <div className="mt-3 max-w-full truncate text-xl font-black text-[#F3F4F6]">{name}</div>
          <div className="mt-1 text-xs text-[#8E95A2]">
            Registriert {formatDay(player.createdAt)}
            {lastOnline !== undefined && ` · Online ${lastOnlineText(lastOnline)}`}
          </div>
        </div>

        <div className="space-y-3">
          {message.text && <Notice tone={message.tone}>{message.text}</Notice>}
          {tempPin && (
            <Notice>
              <div className="flex items-center justify-between gap-3">
                <span>
                  Temporärer PIN: <strong className="text-base tracking-widest">{tempPin}</strong>
                  <br />
                  Beim Anmelden wählt {name} einen eigenen.
                </span>
                <WhatsAppActionButton
                  phone={player.phone}
                  message={`Hoi ${name}, dein temporärer PIN für die PINGKONG LEAGUE ist ${tempPin}. Beim Anmelden wählst du gleich einen neuen.`}
                  label="Senden"
                  tone="orange"
                />
              </div>
            </Notice>
          )}

          {excluded ? (
            <p className="px-1 text-xs leading-relaxed text-[#9CA3AF]">
              Dauerhaft ausgeschlossen: {name} kann sich nicht mehr anmelden und wird nicht mehr eingeteilt.
            </p>
          ) : (
            <StatusSwitch
              player={player}
              status={status}
              busy={busy}
              onSelect={(next, label) =>
                update({ status: next }, next === 'active' ? `${name} ist wieder angemeldet` : `${name}: ${label}`)
              }
            />
          )}

          <RowList>
            <ListRow label="Player Card" value="ansehen" onClick={() => onSelectMember?.(player.id)} />
            {editing === 'name' ? (
              <FieldForm
                {...form}
                id="member-name"
                label="Nickname"
                canSave={text.length >= 2 && text !== name}
                onSave={() => update({ display_name: text }, 'Nickname geändert')}
              >
                <TextInput
                  id="member-name"
                  autoFocus
                  maxLength={40}
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                />
              </FieldForm>
            ) : (
              <ListRow label="Nickname" value={name} onClick={() => edit('name', name)} />
            )}
            {editing === 'phone' ? (
              <FieldForm
                {...form}
                id="member-phone"
                label="WhatsApp-Nummer (ist auch das Login)"
                canSave={text !== '' && text !== player.phone}
                onSave={savePhone}
              >
                <TextInput
                  id="member-phone"
                  type="tel"
                  autoFocus
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                />
              </FieldForm>
            ) : (
              <ListRow label="WhatsApp" value={formatPhone(player.phone)} onClick={() => edit('phone', player.phone)} />
            )}
            {editing === 'level' ? (
              <FieldForm
                {...form}
                id="member-level"
                label="Level (bestimmt Startliga und Niveau-Gruppe)"
                canSave={value !== player.sttClass}
                onSave={() => update({ stt_class: value }, `Level geändert: ${value}`)}
              >
                <Select id="member-level" value={value} onChange={(e) => setValue(e.target.value)}>
                  {STT_LEVEL_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </Select>
              </FieldForm>
            ) : (
              <ListRow label="Level" value={player.sttClass} onClick={() => edit('level', player.sttClass)} />
            )}
            {editing === 'pin' ? (
              <Confirm
                {...form}
                title="PIN zurücksetzen?"
                text={`${name} bekommt einen temporären PIN und wird auf allen Geräten abgemeldet.`}
                yes="Zurücksetzen"
                onYes={doResetPin}
              />
            ) : (
              <ListRow label="PIN" value="zurücksetzen" onClick={() => edit('pin')} />
            )}
            {player.avatarUrl &&
              (editing === 'photo' ? (
                <Confirm
                  {...form}
                  title="Profilbild löschen?"
                  text={`Beim nächsten Öffnen der App lädt ${name} ein neues hoch.`}
                  yes="Löschen"
                  onYes={() => run(() => adminRemoveAvatar(player.id, player.avatarPath), 'Profilbild gelöscht')}
                />
              ) : (
                <ListRow label="Profilbild" value="löschen" onClick={() => edit('photo')} />
              ))}
            {!isMe &&
              (editing === 'role' ? (
                <Confirm
                  {...form}
                  title={isAdmin ? 'Admin-Rechte entfernen?' : 'Admin-Rechte geben?'}
                  text={
                    isAdmin
                      ? `${name} sieht den Admin-Bereich dann nicht mehr.`
                      : `${name} kann dann Mitglieder verwalten und Resultate entscheiden.`
                  }
                  yes={isAdmin ? 'Entfernen' : 'Geben'}
                  onYes={() =>
                    update(
                      { role: isAdmin ? 'player' : 'admin' },
                      isAdmin ? `${name} ist kein Admin mehr` : `${name} ist jetzt Admin`,
                    )
                  }
                />
              ) : (
                <ListRow label="Admin-Rechte" value={isAdmin ? 'ja' : 'nein'} onClick={() => edit('role')} />
              ))}
          </RowList>

          {!isMe &&
            (!isAdmin || excluded) &&
            (editing === 'exclude' ? (
              <div className="mb-2 rounded-xl border border-[#DE754B]/60">
                <Confirm
                  {...form}
                  title={excluded ? 'Ausschluss aufheben?' : `${name} dauerhaft ausschliessen?`}
                  text={
                    excluded
                      ? `${name} ist danach pausiert und meldet sich selbst wieder an.`
                      : `${name} spielt den laufenden Monat fertig, kann sich aber sofort nicht mehr anmelden und wird ab dem nächsten Monat nicht mehr eingeteilt. Resultate bleiben erhalten.`
                  }
                  yes={excluded ? 'Aufheben' : 'Ausschliessen'}
                  onYes={() =>
                    run(
                      () => setExcluded(player.id, !excluded),
                      excluded ? `Ausschluss aufgehoben, ${name} ist pausiert` : `${name} ist ausgeschlossen`,
                    )
                  }
                />
              </div>
            ) : (
              <button
                type="button"
                onClick={() => edit('exclude')}
                className="h-11 w-full text-sm font-bold text-[#8E95A2] hover:text-[#F4ECC2]"
              >
                {excluded ? 'Ausschluss aufheben' : 'Dauerhaft ausschliessen'}
              </button>
            ))}
        </div>
      </div>
    </div>
  );
}
