import { useState } from 'react';
import { setParticipation } from '../backend/actions';
import { monthPhase } from '../rules/deadlines';
import { Button, Card, NameList, Notice } from './ui';

const formatter = new Intl.DateTimeFormat('de-CH', {
  timeZone: 'Europe/Zurich',
  weekday: 'short',
  day: 'numeric',
  month: 'long',
  hour: '2-digit',
  minute: '2-digit',
});
export const formatDeadline = (date) => formatter.format(date);

const monthNameFormatter = new Intl.DateTimeFormat('de-CH', { month: 'long', timeZone: 'UTC' });

/** Monatsname zu einem Liga-Monat ('2027-08-01') mit Versatz in Monaten, z. B. -1 = Vormonat. */
export function monthName(month, offset = 0) {
  const [y, m] = String(month).split('-').map(Number);
  return monthNameFormatter.format(new Date(Date.UTC(y, m - 1 + offset, 1)));
}

/**
 * Text für die eigene Teilnahme. Gesperrt durch den Monatswechsel heisst: im
 * laufenden Monat nicht dabei. Von einem Admin mitten im Monat gesperrt heisst:
 * den laufenden Monat noch fertig spielen, ab dem nächsten gesperrt.
 */
export function participationText({ status, inCurrentLeague, season, nextMonth }) {
  if (status === 'excluded') return 'Du bist von der Liga ausgeschlossen. Bei Fragen hilft ein Club-Admin.';
  if (status === 'blocked') {
    if (season && !inCurrentLeague) {
      return `Du bist im ${monthName(season.month)} gesperrt, weil du im ${monthName(season.month, -1)} deine Pflichtspiele nicht erreicht hast. Für den ${nextMonth} kannst du dich wieder anmelden.`;
    }
    return `Du bist für den ${nextMonth} gesperrt. Du kannst dich selbst wieder anmelden; bei Fragen hilft ein Club-Admin.`;
  }
  if (status === 'paused') return `Du hast dich für den ${nextMonth} abgemeldet.`;
  return `Du bist für den ${nextMonth} angemeldet.`;
}

/**
 * Teilnehmer des nächsten Monats. Wer beim letzten Monatswechsel gesperrt wurde
 * (gesperrt und in keiner Liga des laufenden Monats), sitzt die Sperre jetzt ab
 * und ist für den nächsten Monat nicht gesperrt, nur noch nicht angemeldet.
 * Gesperrt für den nächsten Monat ist nur, wer im laufenden Monat noch spielt
 * und von einem Admin gesperrt wurde.
 */
export function nextMonthGroups(players, statusOf, activeMemberIds) {
  const inLeague = (p) => Boolean(activeMemberIds?.has(p.id));
  return {
    participating: players.filter((p) => statusOf(p) === 'active'),
    paused: players.filter((p) => statusOf(p) === 'paused'),
    notRegistered: players.filter((p) => statusOf(p) === 'blocked' && !inLeague(p)),
    blocked: players.filter((p) => statusOf(p) === 'blocked' && inLeague(p)),
  };
}

/** Teilnahme am Folgemonat und Fristen des laufenden Monats. */
export function MonthTab({ season, me, players, onChanged, nextMonth, onSelectMember, activeMemberIds }) {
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
  const groups = nextMonthGroups(players, statusOf, activeMemberIds);
  const participating = groups.participating;

  const toggle = async () => {
    setBusy(true);
    setMessage({ tone: '', text: '' });
    try {
      const updated = await setParticipation(me.id, paused ? 'active' : 'paused');
      setSavedStatus(updated.status);
      setMessage({
        tone: 'success',
        text: paused
          ? `Du bist für ${nextMonth} wieder dabei.`
          : `Du pausierst im ${nextMonth}. Danach musst du dich selbst wieder anmelden, sonst bleibst du pausiert.`,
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
          {participationText({
            status: myStatus,
            inCurrentLeague: activeMemberIds?.has(me.id),
            season,
            nextMonth,
          })}
        </p>
        {phase === 'planning' && (
          <Notice>
            Die Planung für den nächsten Monat läuft. An- und Abmelden geht bis{' '}
            {formatDeadline(season.deadlines.rosterFreeze)}.
          </Notice>
        )}
        {myStatus === 'excluded' ? null : frozen ? (
          <Notice>Der Kader für den nächsten Monat ist eingefroren. Bei Fragen hilft ein Club-Admin.</Notice>
        ) : (
          <Button variant={paused ? 'primary' : 'secondary'} onClick={toggle} disabled={busy}>
            {paused ? `Für ${nextMonth} anmelden` : `${nextMonth} pausieren`}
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
            Ein eingetragenes Resultat kann der Gegner 24 Stunden lang korrigieren und danach bis zur Resultatsperre anfechten. Wer im Monat die
            Pflichtspiele (mögliche Spiele − 1) nicht erreicht, wird für den nächsten Monat gesperrt.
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
            <NameList players={participating} onSelect={onSelectMember} />
          )}
        </div>
        {[
          { title: 'Pausiert', list: groups.paused },
          { title: 'Noch nicht angemeldet (nach Sperre)', list: groups.notRegistered },
          { title: 'Gesperrt (Pflichtspiele nicht erreicht)', list: groups.blocked },
        ].map(({ title, list }) => (
          <div key={title}>
            <div className="text-xs font-bold text-[#9CA3AF]">
              {title} ({list.length})
            </div>
            {list.length === 0 ? (
              <p className="text-xs text-[#8E95A2]">Niemand.</p>
            ) : (
              <NameList players={list} onSelect={onSelectMember} />
            )}
          </div>
        ))}
      </Card>
    </div>
  );
}
