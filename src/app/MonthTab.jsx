import { useEffect, useMemo, useState } from 'react';
import { Check, Pause } from 'lucide-react';
import { setParticipation } from '../backend/actions';
import { deadlineCountdown, signUpDeadline, signUpPhase } from '../backend/monthStart';
import { useHoldUpdate } from './appUpdate';
import { StartOutlook } from './StartOutlook';
import { Card, Notice } from './ui';
import { ParticipationConfirm } from './ParticipationConfirm';
import { MonthPreview, formatLock } from './MonthPreview';
import { InviteRow } from './InviteRow';
import { inviteLink } from './invite';
import { OutlookTeaser } from './OutlookTeaser';
import { OwnOutlook } from './OwnOutlook';
import { nextMonthPreview } from '../backend/nextMonthPreview';
import { leagueTotals, ownOutlook } from '../backend/ownOutlook';
import { useRunningMonth } from '../backend/useRunningMonth';

const monthNameFormatter = new Intl.DateTimeFormat('de-CH', { month: 'long', timeZone: 'UTC' });

/** Monatsname zu einem Liga-Monat ('2027-08-01') mit Versatz in Monaten, z. B. -1 = Vormonat. */
export function monthName(month, offset = 0) {
  const [y, m] = String(month).split('-').map(Number);
  return monthNameFormatter.format(new Date(Date.UTC(y, m - 1 + offset, 1)));
}

/**
 * Grund, warum jemand nicht mitspielt – nur wenn es einen gibt, der nicht
 * schon an der Auswahl selbst ablesbar ist. Gesperrt durch den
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

/** Kleiner Hinweis unter der Auswahl „Ich spiele mit“ / „Ich pausiere“. */
export function switchHint({ status, frozen, started = true, nextMonth }) {
  // Den ersten Monat startet ein Admin am 1. von Hand, erst dann geht es weiter
  if (frozen && !started) return `Sobald der ${nextMonth} gestartet ist, kannst du wieder wählen.`;
  if (frozen) return 'Ab dem 1. kannst du wieder wählen.';
  if (status === 'paused') return 'Deine Pause gilt, bis du wieder „Ich spiele mit“ wählst.';
  if (status === 'active') return 'Du bist auch in den folgenden Monaten automatisch dabei, bis du pausierst.';
  return null;
}

/** Aktuelle Zeit, läuft im Halbminutentakt mit, solange der Tab offen ist. */
function useNow() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30 * 1000);
    return () => clearInterval(timer);
  }, []);
  return now;
}

/** Bis wann man wählen kann, mit Countdown; am letzten Tag orange. */
function SignUpDeadline({ deadline, now }) {
  const countdown = deadlineCountdown(deadline, now);
  return (
    <div className="mt-3 flex items-center justify-between gap-2">
      <p className="text-[13px] leading-snug text-[#8E95A2]">
        <b className="block font-bold text-[#F3F4F6]">{countdown ? 'An- und abmelden' : 'Anmeldung geschlossen'}</b>
        {countdown ? 'bis' : 'seit'} {formatLock(deadline)}
      </p>
      {countdown && (
        <span
          className={`shrink-0 rounded-full bg-[#24272D] px-2.5 py-1 text-[11px] font-bold whitespace-nowrap ${
            countdown.soon ? 'text-[#DE754B]' : 'text-[#F4ECC2]'
          }`}
        >
          {countdown.text}
        </span>
      )}
    </div>
  );
}

/** Eine der beiden Möglichkeiten; die gewählte ist farbig und hat ein Symbol. */
function Choice({ selected, selectedClass, icon, children, ...props }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      {...props}
      className={`flex h-12 items-center justify-center gap-1.5 rounded-[10px] px-1 text-sm font-bold whitespace-nowrap transition-colors disabled:cursor-not-allowed ${
        selected ? selectedClass : 'text-[#9CA3AF] enabled:hover:text-[#F3F4F6]'
      }`}
    >
      {selected && icon}
      {children}
    </button>
  );
}

/** Teilnahme am Folgemonat und Frist des laufenden Monats. */
export function MonthTab({ season, me, players, onChanged, nextMonth, onSelectMember, activeMemberIds, newMemberIds }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  // Status aus der letzten Antwort der Datenbank, bis die Daten neu geladen sind
  const [savedStatus, setSavedStatus] = useState(null);
  // Offene Rückfrage: 'active' (wieder mitspielen), 'paused' (pausieren) oder null
  const [asking, setAsking] = useState(null);
  useHoldUpdate(busy || Boolean(asking));
  const now = useNow();
  const phase = signUpPhase(season, now);
  const deadline = signUpDeadline(season);
  const frozen = phase === 'rosterFrozen' || phase === 'resultsLocked';
  const myStatus = savedStatus ?? me.status;
  const paused = myStatus !== 'active'; // pausiert oder gesperrt
  // Eigener Status sofort nach dem Klick, die anderen nach dem Neuladen
  const statusOf = (p) => (p.id === me.id ? (savedStatus ?? p.status) : p.status);
  const preview = nextMonthPreview(players, me, statusOf, newMemberIds);
  // Mich immer als angemeldet laden, damit meine letzte Liga beim Umschalten auf „Ich spiele mit“ schon da ist
  const asRegistered = useMemo(
    () => players.map((p) => (p.id === me.id ? { ...p, status: 'active' } : p)),
    [players, me.id],
  );
  const running = useRunningMonth(phase === 'open' ? null : season?.id, asRegistered);
  const planInput = {
    players: players.map((p) => ({ ...p, status: statusOf(p) })),
    activeSeason: season,
    running,
    now,
  };
  const outlook = ownOutlook({ ...planInput, meId: me.id });
  const totals = leagueTotals(planInput);

  const changeStatus = async () => {
    // Die Rückfrage kann über den Anmeldeschluss hinaus offen bleiben
    if (new Date() >= deadline) {
      setAsking(null);
      setError('Die Anmeldung ist seit 22:00 geschlossen.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const updated = await setParticipation(me.id, asking);
      setSavedStatus(updated.status);
      onChanged();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
      setAsking(null);
    }
  };

  const lead = participationText({
    status: myStatus,
    inCurrentLeague: activeMemberIds?.has(me.id),
    season,
    nextMonth,
  });
  const hint = switchHint({ status: myStatus, frozen, started: Boolean(season), nextMonth });

  return (
    <div className="space-y-4">
      <Card className="space-y-3">
        <div className="text-xs font-black tracking-wide text-[#DE754B] uppercase">Deine Teilnahme im {nextMonth}</div>
        {lead && <p className="text-sm text-[#E5E7EB]">{lead}</p>}
        {myStatus !== 'excluded' && (
          <div>
            <div
              role="group"
              aria-label={`Teilnahme im ${nextMonth}`}
              className={`grid grid-cols-2 gap-1 rounded-[14px] border border-[#24272D] bg-[#0C0D10] p-1 ${frozen ? 'opacity-45' : ''}`}
            >
              <Choice
                selected={!paused}
                selectedClass="bg-[#DE754B] text-[#060708]"
                icon={<Check aria-hidden="true" className="h-4 w-4 shrink-0" strokeWidth={3} />}
                disabled={busy || frozen}
                onClick={() => paused && setAsking('active')}
              >
                Ich spiele mit
              </Choice>
              <Choice
                selected={paused}
                selectedClass="bg-[#2B2F37] text-[#F3F4F6]"
                icon={<Pause aria-hidden="true" className="h-4 w-4 shrink-0" fill="currentColor" strokeWidth={0} />}
                disabled={busy || frozen}
                onClick={() => !paused && setAsking('paused')}
              >
                Ich pausiere
              </Choice>
            </div>
            <SignUpDeadline deadline={deadline} now={now} />
            {hint && <p className="mt-2 text-xs text-[#8E95A2]">{hint}</p>}
            {asking && (
              <ParticipationConfirm
                target={asking}
                nextMonth={nextMonth}
                inCurrentLeague={activeMemberIds?.has(me.id)}
                busy={busy}
                onConfirm={changeStatus}
                onCancel={() => setAsking(null)}
              />
            )}
          </div>
        )}
        {error && <Notice tone="error">{error}</Notice>}
        {/* Nach dem Anmeldeschluss wäre die Einladung ein Widerspruch zu „geschlossen“ */}
        {myStatus !== 'excluded' && !frozen && (
          <div className="-mb-4">
            <InviteRow href={inviteLink({ season, nextMonth, now })} />
          </div>
        )}
      </Card>
      {!season && (
        <StartOutlook players={planInput.players} meId={me.id} month={nextMonth} onSelectMember={onSelectMember} />
      )}

      <OwnOutlook
        outlook={outlook}
        month={season && monthName(season.month)}
        nextMonth={nextMonth}
        resultLock={season?.deadlines.resultLock}
        onSelectMember={onSelectMember}
      />

      {season && phase === 'open' && !paused && (
        <OutlookTeaser month={nextMonth} from={season.deadlines.planningFrom} now={now} />
      )}

      <MonthPreview
        me={me}
        preview={preview}
        nextMonth={nextMonth}
        totals={totals}
        registered={!paused}
        onSelectMember={onSelectMember}
      />
    </div>
  );
}
