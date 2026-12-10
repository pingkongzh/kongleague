import { useState } from 'react';
import { setParticipation } from '../backend/actions';
import { monthPhase } from '../rules/deadlines';
import { Card, NameList, Notice } from './ui';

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
 * Grund, warum der Schalter „Ich spiele mit“ aus ist – nur wenn es einen gibt,
 * der nicht schon am Schalter selbst ablesbar ist. Gesperrt durch den
 * Monatswechsel heisst: im laufenden Monat nicht dabei. Von einem Admin mitten
 * im Monat gesperrt heisst: ab dem nächsten Monat gesperrt.
 */
export function participationText({ status, inCurrentLeague, season, nextMonth }) {
  if (status === 'excluded') return 'Du bist von der Liga ausgeschlossen. Bei Fragen hilft ein Club-Admin.';
  if (status === 'blocked') {
    if (season && !inCurrentLeague) {
      return `Du bist im ${monthName(season.month)} gesperrt, weil du im ${monthName(season.month, -1)} deine Pflichtspiele nicht erreicht hast.`;
    }
    return `Ein Admin hat dich für den ${nextMonth} gesperrt. Bei Fragen hilft ein Club-Admin.`;
  }
  return null;
}

/** Kleiner Hinweis unter dem Schalter. */
export function switchHint({ status, frozen }) {
  if (frozen) return 'Anmeldeschluss vorbei, der Kader steht fest.';
  if (status === 'paused') return 'Du bleibst abgemeldet, bis du dich wieder anmeldest.';
  return null;
}

/**
 * Teilnehmer des nächsten Monats: wer angemeldet ist (Offen oder Dabei) und
 * alle anderen (pausiert oder gesperrt). Gründe zeigt die Liste bewusst nicht.
 */
export function nextMonthGroups(players, statusOf) {
  return {
    participating: players.filter((p) => statusOf(p) === 'active'),
    notRegistered: players.filter((p) => statusOf(p) === 'paused' || statusOf(p) === 'blocked'),
  };
}

/** Teilnahme am Folgemonat und Fristen des laufenden Monats. */
export function MonthTab({ season, me, players, onChanged, nextMonth, onSelectMember, activeMemberIds }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  // Status aus der letzten Antwort der Datenbank, bis die Daten neu geladen sind
  const [savedStatus, setSavedStatus] = useState(null);
  const now = new Date();
  const phase = season ? monthPhase(now, season.deadlines) : 'open';
  const frozen = phase === 'rosterFrozen' || phase === 'resultsLocked';
  const myStatus = savedStatus ?? me.status;
  const paused = myStatus !== 'active'; // pausiert oder gesperrt
  // Eigener Status sofort nach dem Klick, die anderen nach dem Neuladen
  const statusOf = (p) => (p.id === me.id ? (savedStatus ?? p.status) : p.status);
  const groups = nextMonthGroups(players, statusOf);
  const participating = groups.participating;

  const toggle = async () => {
    setBusy(true);
    setError('');
    try {
      const updated = await setParticipation(me.id, paused ? 'active' : 'paused');
      setSavedStatus(updated.status);
      onChanged();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const lead = participationText({
    status: myStatus,
    inCurrentLeague: activeMemberIds?.has(me.id),
    season,
    nextMonth,
  });
  const hint = switchHint({ status: myStatus, frozen });

  return (
    <div className="space-y-4">
      <Card className="space-y-3">
        <div className="text-xs font-black tracking-wide text-[#DE754B] uppercase">
          Deine Teilnahme im {nextMonth}
        </div>
        {lead && <p className="text-sm text-[#E5E7EB]">{lead}</p>}
        {myStatus !== 'excluded' && (
          <div>
            <div className="flex items-center justify-between gap-3 rounded-xl border border-[#24272D] bg-[#0C0D10] px-3.5 py-3">
              <span id="participation-label" className="text-[15px] font-bold text-[#F3F4F6]">
                Ich spiele mit
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={!paused}
                aria-labelledby="participation-label"
                disabled={busy || frozen}
                onClick={toggle}
                className={`relative h-8 w-[52px] shrink-0 rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
                  paused ? 'bg-[#2B2F37]' : 'bg-[#DE754B]'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`absolute top-[3px] left-[3px] h-[26px] w-[26px] rounded-full bg-white shadow transition-transform ${
                    paused ? '' : 'translate-x-5'
                  }`}
                />
              </button>
            </div>
            {hint && <p className="mt-2 text-xs text-[#8E95A2]">{hint}</p>}
          </div>
        )}
        {error && <Notice tone="error">{error}</Notice>}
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
        <div>
          <div className="text-xs font-bold text-[#9CA3AF]">Nicht angemeldet ({groups.notRegistered.length})</div>
          {groups.notRegistered.length === 0 ? (
            <p className="text-xs text-[#8E95A2]">Niemand.</p>
          ) : (
            <NameList players={groups.notRegistered} onSelect={onSelectMember} />
          )}
        </div>
      </Card>
    </div>
  );
}
