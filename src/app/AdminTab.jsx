import { useEffect, useState } from 'react';
import { adminUpdateProfile, resetResult, setExcluded, triggerRollover, undoLastRollover } from '../backend/actions';
import { backendConfig } from '../backend/config';
import { resetPin } from '../backend/auth';
import { adminRemoveAvatar } from '../backend/avatar';
import { PlayerAvatar } from '../components/PlayerAvatar';
import { MEMBER_STATUS, memberStatus } from '../backend/memberStatus';
import { matchesMember } from '../backend/memberSearch';
import { MEMBER_SORTS, formatDay, lastOnlineText, loadLastOnline, sortMembers } from '../backend/memberActivity';
import { WhatsAppActionButton } from '../components/WhatsApp';
import { formatPhone, toE164 } from '../lib/phone';
import { STT_LEVEL_OPTIONS } from '../lib/constants';
import { GroupPreview } from './GroupPreview';
import { RequiredGames } from './RequiredGames';
import { Button, Card, Notice, Select, TextInput } from './ui';

function MemberRow({ player, status, lastOnline, isMe, onChanged, onMessage, onSelectMember }) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(player.nickname);
  const [nameError, setNameError] = useState('');
  const [phone, setPhone] = useState(player.phone);
  const [tempPin, setTempPin] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirmExclude, setConfirmExclude] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const excluded = player.status === 'excluded';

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
      setConfirmReset(false);
    });

  // Fehler (z. B. Name schon vergeben) direkt beim Feld zeigen, die Meldung oben ist in der langen Liste nicht sichtbar.
  const saveName = async (e) => {
    e.preventDefault();
    const nickname = name.trim();
    setBusy(true);
    setNameError('');
    try {
      await adminUpdateProfile(player.id, { display_name: nickname });
      onMessage({ tone: 'success', text: `${player.nickname} heisst jetzt ${nickname}` });
      setEditing(false);
      onChanged();
    } catch (error) {
      setNameError(error.message);
    } finally {
      setBusy(false);
    }
  };

  const savePhone = () => {
    const normalized = toE164(phone);
    if (!normalized) {
      onMessage({ tone: 'error', text: 'Ungültige Telefonnummer' });
      return;
    }
    run(async () => {
      await adminUpdateProfile(player.id, { phone: normalized });
      setEditing(false);
    }, `Nummer von ${player.nickname} geändert`);
  };

  return (
    <li className="space-y-2 py-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="truncate text-sm font-bold text-[#F3F4F6]">
            <button
              type="button"
              onClick={() => onSelectMember?.(player.id)}
              className="underline decoration-[#DE754B]/45 underline-offset-2"
            >
              {player.nickname}
            </button>
            {player.role === 'admin' && (
              <span className="ml-2 rounded bg-[#DE754B]/20 px-1.5 py-0.5 text-[10px] font-black text-[#DE754B]">
                Admin
              </span>
            )}
            <span className={`ml-2 rounded px-1.5 py-0.5 text-[10px] font-bold ${MEMBER_STATUS[status].className}`}>
              {MEMBER_STATUS[status].label}
            </span>
          </div>
          <div className="text-[11px] text-[#8E95A2]">
            {formatPhone(player.phone)} · {player.sttClass}
          </div>
          <div className="text-[11px] text-[#8E95A2]">
            Registriert {formatDay(player.createdAt)}
            {lastOnline !== undefined && (
              <>
                {' · '}Online <span className="text-[#F4ECC2]">{lastOnlineText(lastOnline)}</span>
              </>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditing((v) => !v);
            setName(player.nickname);
            setNameError('');
            setConfirmReset(false);
            setConfirmExclude(false);
          }}
          aria-label={editing ? `Bearbeiten von ${player.nickname} schliessen` : `${player.nickname} bearbeiten`}
          aria-expanded={editing}
          title={editing ? 'Schliessen' : 'Bearbeiten'}
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ring-1 transition ${
            editing
              ? 'bg-[#DE754B] text-[#060708] ring-[#DE754B]'
              : 'bg-[#14161A] text-[#F4ECC2] ring-[#2B2F37] hover:ring-[#DE754B]'
          }`}
        >
          {editing ? (
            <span aria-hidden="true" className="text-lg leading-none font-black">
              ×
            </span>
          ) : (
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="h-4 w-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 20h9" />
              <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
            </svg>
          )}
        </button>
      </div>

      {editing && (
        <div className="space-y-2 rounded-xl bg-[#0C0D10] p-3">
          <form onSubmit={saveName} className="space-y-2">
            <label className="block text-[11px] font-bold text-[#F4ECC2]" htmlFor={`name-${player.id}`}>
              Nickname
            </label>
            <div className="flex gap-2">
              <TextInput
                id={`name-${player.id}`}
                maxLength={40}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setNameError('');
                }}
              />
              <Button type="submit" disabled={busy || name.trim().length < 2 || name.trim() === player.nickname}>
                Speichern
              </Button>
            </div>
            {nameError && <Notice tone="error">{nameError}</Notice>}
          </form>
          {confirmReset ? (
            <div className="space-y-2 rounded-lg bg-[#291711] p-2 ring-1 ring-[#DE754B]/40">
              <div className="text-[11px] font-bold text-[#F4ECC2]">
                PIN von {player.nickname} wirklich zurücksetzen?
              </div>
              <p className="text-[10px] text-[#8E95A2]">
                {player.nickname} bekommt einen temporären PIN und wird auf allen Geräten abgemeldet.
              </p>
              <div className="flex gap-1.5">
                <Button className="px-2.5 py-1.5 text-[11px]" disabled={busy} onClick={doReset}>
                  Ja, zurücksetzen
                </Button>
                <Button
                  variant="secondary"
                  className="px-2.5 py-1.5 text-[11px]"
                  disabled={busy}
                  onClick={() => setConfirmReset(false)}
                >
                  Abbrechen
                </Button>
              </div>
            </div>
          ) : (
            <Button
              variant="secondary"
              className="w-full px-2.5 py-1.5 text-[11px]"
              disabled={busy}
              onClick={() => setConfirmReset(true)}
            >
              PIN zurücksetzen
            </Button>
          )}
          <label className="block text-[11px] font-bold text-[#F4ECC2]" htmlFor={`phone-${player.id}`}>
            WhatsApp-Nummer (= Login)
          </label>
          <div className="flex gap-2">
            <TextInput id={`phone-${player.id}`} type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
            <Button disabled={busy || phone === player.phone} onClick={savePhone}>
              Speichern
            </Button>
          </div>
          <label className="block pt-1 text-[11px] font-bold text-[#F4ECC2]" htmlFor={`level-${player.id}`}>
            Level (bestimmt Startliga und Niveau-Gruppe)
          </label>
          <Select
            id={`level-${player.id}`}
            value={player.sttClass}
            disabled={busy}
            onChange={(e) =>
              run(
                () => adminUpdateProfile(player.id, { stt_class: e.target.value }),
                `Level von ${player.nickname}: ${e.target.value}`,
              )
            }
          >
            {STT_LEVEL_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </Select>
          {!excluded && (
            <div className="space-y-1 pt-1">
              <div className="text-[11px] font-bold text-[#F4ECC2]">Status für den nächsten Monat</div>
              <div className="grid grid-cols-3 gap-1">
                {[
                  {
                    value: 'active',
                    label: status === 'offen' ? 'Offen' : 'Dabei',
                  },
                  { value: 'paused', label: 'Pausiert' },
                  { value: 'blocked', label: 'Gesperrt' },
                ].map((o) => (
                  <button
                    key={o.value}
                    type="button"
                    disabled={busy || player.status === o.value}
                    onClick={() =>
                      run(
                        () => adminUpdateProfile(player.id, { status: o.value }),
                        `${player.nickname}: ${o.value === 'active' ? 'wieder angemeldet' : o.label.toLowerCase()}`,
                      )
                    }
                    className={`rounded-lg py-1.5 text-[11px] font-bold transition ${
                      player.status === o.value
                        ? 'bg-[#DE754B] text-[#060708]'
                        : 'bg-[#14161A] text-[#9CA3AF] ring-1 ring-[#2B2F37] hover:text-[#F4ECC2]'
                    }`}
                  >
                    {o.label}
                  </button>
                ))}
              </div>
              <p className="text-[10px] text-[#8E95A2]">
                „Dabei“ und „Offen“ sind beide angemeldet: Offen heisst, noch keiner Liga zugeteilt.
              </p>
            </div>
          )}
          <div className="flex items-center justify-between gap-2 pt-1">
            <span className="flex items-center gap-2 text-[11px] text-[#8E95A2]">
              <PlayerAvatar player={player} sizeClass="h-8 w-8 text-[11px]" />
              {player.avatarUrl ? 'Profilbild' : 'Kein Profilbild'}
            </span>
            {player.avatarUrl && (
              <Button
                variant="secondary"
                className="px-2.5 py-1.5 text-[11px]"
                disabled={busy}
                onClick={() =>
                  run(
                    () => adminRemoveAvatar(player.id, player.avatarPath),
                    `Profilbild von ${player.nickname} gelöscht. Beim nächsten Öffnen muss ein neues hochgeladen werden.`,
                  )
                }
              >
                Bild löschen
              </Button>
            )}
          </div>
          {!isMe && (
            <div className="flex items-center justify-between gap-2 pt-1">
              <span className="text-[11px] text-[#8E95A2]">
                {player.role === 'admin' ? 'Ist Admin' : 'Ist Spieler'}
              </span>
              <Button
                variant="secondary"
                className="px-2.5 py-1.5 text-[11px]"
                disabled={busy}
                onClick={() =>
                  run(
                    () =>
                      adminUpdateProfile(player.id, {
                        role: player.role === 'admin' ? 'player' : 'admin',
                      }),
                    player.role === 'admin'
                      ? `${player.nickname} ist kein Admin mehr`
                      : `${player.nickname} ist jetzt Admin`,
                  )
                }
              >
                {player.role === 'admin' ? 'Admin-Rechte entfernen' : 'Admin-Rechte geben'}
              </Button>
            </div>
          )}
          {!isMe && (player.role !== 'admin' || excluded) && (
            <div className="space-y-2 border-t border-[#24272D] pt-2">
              <p className="text-[10px] text-[#8E95A2]">
                {excluded
                  ? `${player.nickname} ist dauerhaft ausgeschlossen und kann sich nicht anmelden. Nach dem Aufheben ist ${player.nickname} pausiert und meldet sich selbst wieder an.`
                  : 'Ausschliessen: spielt den laufenden Monat fertig, kann sich sofort nicht mehr anmelden und wird ab dem nächsten Monat nicht mehr eingeteilt. Resultate bleiben erhalten.'}
              </p>
              {confirmExclude ? (
                <div className="space-y-2 rounded-lg bg-rose-500/10 p-2 ring-1 ring-rose-500/30">
                  <div className="text-[11px] font-bold text-rose-200">
                    {excluded
                      ? `Ausschluss von ${player.nickname} wirklich aufheben?`
                      : `${player.nickname} wirklich dauerhaft ausschliessen?`}
                  </div>
                  <div className="flex gap-1.5">
                    <Button
                      className="px-2.5 py-1.5 text-[11px]"
                      disabled={busy}
                      onClick={() =>
                        run(
                          async () => {
                            await setExcluded(player.id, !excluded);
                            setConfirmExclude(false);
                          },
                          excluded
                            ? `Ausschluss von ${player.nickname} aufgehoben. ${player.nickname} ist pausiert und kann sich wieder anmelden.`
                            : `${player.nickname} ist ausgeschlossen.`,
                        )
                      }
                    >
                      {excluded ? 'Ja, aufheben' : 'Ja, ausschliessen'}
                    </Button>
                    <Button
                      variant="secondary"
                      className="px-2.5 py-1.5 text-[11px]"
                      disabled={busy}
                      onClick={() => setConfirmExclude(false)}
                    >
                      Abbrechen
                    </Button>
                  </div>
                </div>
              ) : (
                <Button
                  variant="secondary"
                  className="w-full px-2.5 py-1.5 text-[11px]"
                  disabled={busy}
                  onClick={() => setConfirmExclude(true)}
                >
                  {excluded ? 'Ausschluss aufheben' : 'Dauerhaft ausschliessen'}
                </Button>
              )}
            </div>
          )}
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
              tone="orange"
            />
          </div>
        </Notice>
      )}
    </li>
  );
}

/** Wer was sagt, z. B. „Noa sagt 2:3, Mika ist nicht einverstanden (zuerst 1:3)“. */
function disputeText(m, playersById) {
  const name = (id) => playersById[id]?.nickname || 'Ehemaliges Mitglied';
  const first = m.previousScore1 === null ? '' : ` (zuerst ${m.previousScore1}:${m.previousScore2})`;
  return `${name(m.enteredBy)} sagt ${m.score1}:${m.score2}, ${name(m.disputedBy)} ist nicht einverstanden${first}`;
}

function DisputedMatches({ me, disputed, playersById, onDecide, onChanged, onMessage }) {
  const [busyId, setBusyId] = useState(null);

  const reset = async (m) => {
    setBusyId(m.id);
    try {
      await resetResult(m.id);
      onMessage({
        tone: 'success',
        text: 'Resultat zurückgesetzt, die Partie ist wieder offen',
      });
      onChanged();
    } catch (error) {
      onMessage({ tone: 'error', text: error.message });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <Card className={`space-y-2 ${disputed.length ? 'border-amber-500/50' : ''}`}>
      <div className="text-xs font-black tracking-wide text-[#DE754B] uppercase">Nicht einig ({disputed.length})</div>
      {disputed.length === 0 ? (
        <p className="text-xs text-[#8E95A2]">Alle sind sich einig.</p>
      ) : (
        <ul className="divide-y divide-[#24272D]">
          {disputed.map((m) => (
            <li key={m.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
              <div className="text-xs text-[#E5E7EB]">
                <strong>{playersById[m.player1Id]?.nickname}</strong> {m.score1} : {m.score2}{' '}
                <strong>{playersById[m.player2Id]?.nickname}</strong>
                <div className="text-[11px] text-[#8E95A2]">
                  {m.seasonLabel} · {disputeText(m, playersById)}
                  {!m.seasonActive && ' · Monat schon abgeschlossen, Entscheid ändert nur noch die Tabelle'}
                </div>
              </div>
              {[m.player1Id, m.player2Id].includes(me.id) ? (
                <span className="text-[11px] text-[#8E95A2]">Dein Spiel, ein anderer Admin entscheidet</span>
              ) : (
                <div className="flex gap-1.5">
                  <Button className="px-2.5 py-1.5 text-[11px]" onClick={() => onDecide(m)}>
                    Entscheiden
                  </Button>
                  {m.seasonActive && (
                    <Button
                      variant="secondary"
                      className="px-2.5 py-1.5 text-[11px]"
                      disabled={busyId === m.id}
                      onClick={() => reset(m)}
                    >
                      Zurücksetzen
                    </Button>
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      <p className="text-[11px] text-[#8E95A2]">
        Nach dem Entscheid ist die Partie abgeschlossen: Die beiden können sie nicht mehr ändern.
      </p>
    </Card>
  );
}

function UndoRollover({ activeSeason, onChanged, onMessage }) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  const undo = async () => {
    setBusy(true);
    try {
      const result = await undoLastRollover();
      onMessage({
        tone: 'success',
        text: result.reopened_month
          ? 'Monatswechsel rückgängig gemacht: Der vorherige Monat läuft wieder.'
          : 'Startmonat gelöscht.',
      });
      onChanged();
    } catch (error) {
      onMessage({ tone: 'error', text: error.message });
    } finally {
      setBusy(false);
      setConfirming(false);
    }
  };

  if (!confirming) {
    return (
      <button
        type="button"
        onClick={() => setConfirming(true)}
        className="text-[11px] font-bold text-[#8E95A2] underline hover:text-[#F4ECC2]"
      >
        Letzten Monatswechsel rückgängig machen
      </button>
    );
  }
  return (
    <div className="space-y-2 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3">
      <p className="text-xs text-rose-100">
        <strong>Achtung:</strong> {activeSeason.label} wird gelöscht, mit allen Ligen und allen dort schon eingetragenen
        Resultaten. Der vorherige Monat wird wieder geöffnet, automatische Pausen werden aufgehoben. Das lässt sich
        nicht rückgängig machen.
      </p>
      {!backendConfig.isDevProject && (
        <p className="text-[11px] text-rose-200/80">
          Ist der vorherige Monat schon vorbei, schliesst ihn der automatische Wechsel innerhalb einer Stunde wieder ab.
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button variant="danger" onClick={undo} disabled={busy}>
          {busy ? 'Läuft …' : `Ja, ${activeSeason.label} löschen`}
        </Button>
        <Button variant="secondary" onClick={() => setConfirming(false)} disabled={busy}>
          Abbrechen
        </Button>
      </div>
    </div>
  );
}

function MonthControl({ activeSeason, activeCount, openDisputes, onChanged, onMessage }) {
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const early = backendConfig.isDevProject;

  const run = async () => {
    setBusy(true);
    onMessage({ tone: '', text: '' });
    try {
      const result = await triggerRollover({
        force: Boolean(activeSeason) && early,
      });
      if (result.status === 'done') {
        onMessage({
          tone: 'success',
          text:
            result.kind === 'start'
              ? `Startmonat angelegt: ${result.players} Spieler in ${result.leagues} Ligen`
              : `Neuer Monat gestartet: ${result.players} Spieler in ${result.leagues} Ligen · ` +
                `${result.promoted} Auf-, ${result.relegated} Absteiger, ${result.autoPaused} gesperrt (Pflichtspiele nicht erreicht)`,
        });
      } else if (result.status === 'not_due') {
        onMessage({
          tone: 'info',
          text: 'Der Monat ist noch nicht vorbei. Der Wechsel läuft automatisch am 1. um 00:00.',
        });
      } else {
        onMessage({ tone: 'info', text: result.reason || 'Nichts zu tun' });
      }
      onChanged();
    } catch (error) {
      onMessage({ tone: 'error', text: error.message });
    } finally {
      setBusy(false);
      setConfirming(false);
    }
  };

  if (!activeSeason) {
    return (
      <Card className="space-y-2">
        <div className="text-xs font-black tracking-wide text-[#DE754B] uppercase">Startmonat</div>
        <p className="text-xs text-[#E5E7EB]">
          Noch läuft kein Liga-Monat. Hier verteilst du alle {activeCount} angemeldeten Mitglieder nach Klassierung auf
          Ligen zu 3–5 Spielern und erstellst den Spielplan für diesen Monat.
        </p>
        <Button onClick={run} disabled={busy || activeCount < 3}>
          Startmonat anlegen
        </Button>
        {activeCount < 3 && <p className="text-[11px] text-[#8E95A2]">Dafür braucht es mindestens 3 Mitglieder.</p>}
      </Card>
    );
  }

  return (
    <Card className="space-y-2">
      <div className="text-xs font-black tracking-wide text-[#DE754B] uppercase">
        Monatswechsel {activeSeason.label}
      </div>
      <p className="text-xs text-[#E5E7EB]">
        Der Wechsel läuft automatisch am 1. um 00:00: Endtabelle, Auf- und Abstieg, Sperre ohne Pflichtspiele, Spielen,
        Neue einstufen, Ligen ausgleichen, neuer Spielplan.
      </p>
      {openDisputes > 0 && (
        <Notice tone="error">
          Bei {openDisputes === 1 ? '1 Spiel' : `${openDisputes} Spielen`} sind sich die beiden nicht einig. Bitte vor dem Monatswechsel entscheiden; sonst zählt für die Einteilung das eingetragene Resultat.
        </Notice>
      )}
      {early ? (
        <p className="text-[11px] text-amber-300">
          Testversion: Du kannst den Monat hier vorzeitig abschliessen und so mehrere Monate hintereinander
          durchspielen.
        </p>
      ) : (
        <p className="text-[11px] text-[#8E95A2]">
          Von Hand nur nötig, falls der automatische Wechsel nicht gelaufen ist.
        </p>
      )}
      {confirming ? (
        <div className="flex flex-wrap gap-2">
          <Button onClick={run} disabled={busy}>
            {busy ? 'Läuft …' : `Ja, ${activeSeason.label} abschliessen`}
          </Button>
          <Button variant="secondary" onClick={() => setConfirming(false)} disabled={busy}>
            Abbrechen
          </Button>
        </div>
      ) : (
        <Button variant="secondary" onClick={() => setConfirming(true)}>
          Monat jetzt abschliessen
        </Button>
      )}
      <div className="border-t border-[#24272D] pt-2">
        <UndoRollover activeSeason={activeSeason} onChanged={onChanged} onMessage={onMessage} />
      </div>
    </Card>
  );
}

/** Knöpfe wie beim Status; nochmals tippen dreht die Reihenfolge um (ausser beim Namen). */
function SortBar({ sorts, sort, onSort }) {
  return (
    <div className="mt-3 flex items-center gap-1.5 border-t border-[#24272D] pt-3">
      <span className="mr-1 text-[11px] text-[#8E95A2]">Sortieren</span>
      {sorts.map(({ key, label }) => {
        const selected = sort.key === key;
        return (
          <button
            key={key}
            type="button"
            aria-pressed={selected}
            onClick={() => onSort({ key, reversed: key !== 'name' && selected && !sort.reversed })}
            className={`rounded-full bg-[#14161A] px-2.5 py-1 text-[11px] font-bold ring-1 transition ${
              selected ? 'text-[#DE754B] ring-[#DE754B]' : 'text-[#9CA3AF] ring-[#2B2F37] hover:text-[#F4ECC2]'
            }`}
          >
            {label}
            {selected && key !== 'name' && (
              <span aria-label={sort.reversed ? 'Älteste zuerst' : 'Neueste zuerst'}>
                {sort.reversed ? ' ↑' : ' ↓'}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function AdminTab({
  me,
  players,
  playersById,
  activeSeason,
  activeMemberIds,
  disputedMatches = [],
  onDecide,
  onChanged,
  onSelectMember,
}) {
  const [message, setMessage] = useState({ tone: '', text: '' });
  const [filter, setFilter] = useState('alle');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState({ key: 'name', reversed: false });
  // null = nicht geladen; dann fehlen nur die Angabe und die Sortierung danach
  const [lastOnline, setLastOnline] = useState(null);
  useEffect(() => {
    let current = true;
    loadLastOnline()
      .then((result) => current && setLastOnline(result))
      .catch((error) => console.error('Zuletzt online nicht geladen:', error.message));
    return () => {
      current = false;
    };
  }, []);
  const sorts = MEMBER_SORTS.filter((o) => lastOnline || o.key !== 'online');
  const statusById = Object.fromEntries(players.map((p) => [p.id, memberStatus(p, activeMemberIds)]));
  // Die Zahlen an den Status-Knöpfen zählen nur die Treffer der Suche
  const found = players.filter((p) => matchesMember(p, query));
  const counts = found.reduce(
    (acc, p) => ({
      ...acc,
      [statusById[p.id]]: (acc[statusById[p.id]] || 0) + 1,
    }),
    {},
  );
  const visible = sortMembers(
    filter === 'alle' ? found : found.filter((p) => statusById[p.id] === filter),
    sort,
    lastOnline || {},
  );
  const activeCount = players.filter((p) => p.status === 'active').length;

  return (
    <div className="space-y-4">
      {message.text && <Notice tone={message.tone === 'info' ? 'info' : message.tone}>{message.text}</Notice>}

      <MonthControl
        activeSeason={activeSeason}
        activeCount={activeCount}
        openDisputes={disputedMatches.filter((m) => m.seasonActive).length}
        onChanged={onChanged}
        onMessage={setMessage}
      />

      <div className="flex flex-wrap justify-end gap-2">
        <RequiredGames
          me={me}
          players={players}
          activeSeason={activeSeason}
          lastOnline={lastOnline}
          onSelectMember={onSelectMember}
        />
        <GroupPreview players={players} activeSeason={activeSeason} onSelectMember={onSelectMember} />
      </div>

      <DisputedMatches
        me={me}
        disputed={disputedMatches}
        playersById={playersById}
        onDecide={onDecide}
        onChanged={onChanged}
        onMessage={setMessage}
      />

      <Card>
        <div className="text-xs font-black tracking-wide text-[#DE754B] uppercase">Mitglieder ({players.length})</div>
        <div className="relative mt-3">
          <TextInput
            type="text"
            inputMode="search"
            enterKeyHint="search"
            autoComplete="off"
            autoCorrect="off"
            aria-label="Mitglied suchen"
            placeholder="Name oder Nummer suchen"
            className="pr-11"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Suche löschen"
              className="absolute inset-y-0 right-0 w-11 text-lg font-black text-[#8E95A2] hover:text-[#F4ECC2]"
            >
              ×
            </button>
          )}
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {['alle', 'dabei', 'offen', 'pausiert', 'gesperrt', 'ausgeschlossen'].map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                filter === f
                  ? 'bg-[#DE754B] text-[#060708]'
                  : 'bg-[#14161A] text-[#9CA3AF] ring-1 ring-[#2B2F37] hover:text-[#F4ECC2]'
              }`}
            >
              {f === 'alle' ? 'Alle' : MEMBER_STATUS[f].label} ({f === 'alle' ? found.length : counts[f] || 0})
            </button>
          ))}
        </div>
        <SortBar sorts={sorts} sort={sort} onSort={setSort} />
        {visible.length === 0 && (
          <p className="mt-3 text-xs text-[#8E95A2]">
            {query.trim() ? 'Niemand gefunden.' : 'Niemand mit diesem Status.'}
            {found.length > 0 && query.trim() && ' Mit anderem Status gibt es Treffer.'}
          </p>
        )}
        <ul className="divide-y divide-[#24272D]">
          {visible.map((p) => (
            <MemberRow
              key={p.id}
              player={p}
              status={statusById[p.id]}
              lastOnline={lastOnline ? (lastOnline[p.id] ?? null) : undefined}
              onSelectMember={onSelectMember}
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
