import { useState } from 'react';
import { setParticipation } from '../backend/actions';
import { monthPhase } from '../rules/deadlines';
import { Button, Card, Notice } from './ui';

const formatter = new Intl.DateTimeFormat('de-CH', {
  timeZone: 'Europe/Zurich',
  weekday: 'short',
  day: 'numeric',
  month: 'long',
  hour: '2-digit',
  minute: '2-digit',
});
export const formatDeadline = (date) => formatter.format(date);

/** Teilnahme am Folgemonat und Fristen des laufenden Monats. */
export function MonthTab({ season, me, players, onChanged, nextMonth }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState({ tone: '', text: '' });
  // Status aus der letzten Antwort der Datenbank, bis die Daten neu geladen sind
  const [savedStatus, setSavedStatus] = useState(null);
  const now = new Date();
  const phase = season ? monthPhase(now, season.deadlines) : 'open';
  const frozen = phase === 'rosterFrozen' || phase === 'resultsLocked';
  const myStatus = savedStatus ?? me.status;
  const paused = myStatus !== 'active'; // pausiert oder gesperrt
  // Eigener Status sofort nach dem Klick, die anderen nach dem Neuladen
  const statusOf = (p) => (p.id === me.id ? (savedStatus ?? p.status) : p.status);
  const pausedPlayers = players.filter((p) => statusOf(p) === 'paused');
  const blockedPlayers = players.filter((p) => statusOf(p) === 'blocked');
  const participating = players.filter((p) => statusOf(p) === 'active');

  const toggle = async () => {
    setBusy(true);
    setMessage({ tone: '', text: '' });
    try {
      const updated = await setParticipation(me.id, paused ? 'active' : 'paused');
      setSavedStatus(updated.status);
      setMessage({
        tone: 'success',
        text: paused ? `Du bist für ${nextMonth} wieder dabei.` : `Du pausierst im ${nextMonth}.`,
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
      <Card className="space-y-3">
        <div className="text-xs font-black tracking-wide text-[#DE754B] uppercase">
          Deine Teilnahme im {nextMonth}
        </div>
        <p className="text-sm text-[#E5E7EB]">
          {myStatus === 'blocked'
            ? `Du bist für ${nextMonth} gesperrt, weil du im letzten Monat kein Spiel hattest. Mit einem Klick bist du wieder dabei.`
            : myStatus === 'paused'
              ? `Du hast dich für ${nextMonth} abgemeldet.`
              : `Du bist für ${nextMonth} angemeldet.`}
        </p>
        {phase === 'planning' && (
          <Notice>
            Die Planung für den nächsten Monat läuft. An- und Abmelden geht bis{' '}
            {formatDeadline(season.deadlines.rosterFreeze)}.
          </Notice>
        )}
        {frozen ? (
          <Notice>Der Kader für den nächsten Monat ist eingefroren. Bei Fragen hilft ein Club-Admin.</Notice>
        ) : (
          <Button variant={paused ? 'primary' : 'secondary'} onClick={toggle} disabled={busy}>
            {paused ? 'Wieder anmelden' : 'Nächsten Monat pausieren'}
          </Button>
        )}
        {message.text && <Notice tone={message.tone}>{message.text}</Notice>}
      </Card>

      {season ? (
        <Card className="space-y-2">
          <div className="text-xs font-black tracking-wide text-[#DE754B] uppercase">
            Aktuelle Fristen
          </div>
          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 text-xs">
            <dt className="text-[#8E95A2]">An-/Abmelden für {nextMonth} bis</dt>
            <dd className="text-[#F3F4F6]">{formatDeadline(season.deadlines.rosterFreeze)}</dd>
            <dt className="text-[#8E95A2]">Resultate {season.label} bis</dt>
            <dd className="text-[#F3F4F6]">{formatDeadline(season.deadlines.resultLock)}</dd>
          </dl>
          <p className="text-[11px] text-[#8E95A2]">
            Ein eingetragenes Resultat kann der Gegner 24 Stunden lang korrigieren. Wer im Monat kein
            Spiel hat, wird für den nächsten Monat gesperrt.
          </p>
        </Card>
      ) : (
        <Card>
          <p className="text-sm text-[#E5E7EB]">
            Die Liga hat noch nicht begonnen. Im Startmonat werden alle angemeldeten Mitglieder nach
            Klassierung auf die Ligen verteilt.
          </p>
        </Card>
      )}

      <Card className="space-y-3">
        <div className="text-xs font-black tracking-wide text-[#DE754B] uppercase">
          Teilnehmer {nextMonth}
        </div>
        <div>
          <div className="text-xs font-bold text-[#9CA3AF]">Dabei ({participating.length})</div>
          {participating.length === 0 ? (
            <p className="text-xs text-[#8E95A2]">Noch niemand.</p>
          ) : (
            <p className="mt-1 text-xs leading-relaxed text-[#E5E7EB]">
              {participating.map((p) => p.nickname).join(' · ')}
            </p>
          )}
        </div>
        {[
          { title: 'Pausiert', list: pausedPlayers },
          { title: 'Gesperrt (0 Spiele)', list: blockedPlayers },
        ].map(({ title, list }) => (
          <div key={title}>
            <div className="text-xs font-bold text-[#9CA3AF]">
              {title} ({list.length})
            </div>
            {list.length === 0 ? (
              <p className="text-xs text-[#8E95A2]">Niemand.</p>
            ) : (
              <p className="mt-1 text-xs leading-relaxed text-[#E5E7EB]">
                {list.map((p) => p.nickname).join(' · ')}
              </p>
            )}
          </div>
        ))}
      </Card>
    </div>
  );
}
