import { useEffect, useMemo, useState } from 'react';
import { Check, Pause } from 'lucide-react';
import { setParticipation } from '../backend/actions';
import { deadlineCountdown, signUpDeadline, signUpPhase } from '../backend/monthStart';
import { useHoldUpdate } from './appUpdate';
import { StartOutlook } from './StartOutlook';
import { Card, Notice } from './ui';
import { ParticipationConfirm } from './ParticipationConfirm';
import { MonthPreview, formatDay, formatLock } from './MonthPreview';
import { inviteLink } from './invite';
import { OutlookTeaser } from './OutlookTeaser';
import { OwnOutlook, SignUpAgain } from './OwnOutlook';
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

/** Satz unter der Auswahl nach dem Anmeldeschluss. started: Läuft schon ein Monat? Den ersten startet ein Admin von Hand. */
export function closedText({ started, nextMonth }) {
  const reopens = started ? 'Ab dem 1.' : `Sobald der ${nextMonth} gestartet ist,`;
  return `Anmeldung geschlossen. ${reopens} kannst du wieder wählen.`;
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

/** „Abmelden bis 31. Januar, 22:00“, für Pausierte „Anmelden bis …“; in den letzten Tagen mit Countdown, am letzten orange. */
function SignUpUntil({ paused, deadline, now }) {
  const countdown = deadlineCountdown(deadline, now);
  return (
    <>
      {paused ? 'Anmelden' : 'Abmelden'} bis {formatLock(deadline)}
      {countdown && (
        <>
          <span className="max-[339px]:hidden"> ·</span>{' '}
          <b className={`whitespace-nowrap ${countdown.soon ? 'text-[#DE754B]' : 'text-[#F4ECC2]'}`}>
            {countdown.text}
          </b>
        </>
      )}
    </>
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
  // Wer gesperrt ist, hat nichts zu wählen und steht bei den Pausierten
  const banned = Boolean(outlook?.banned || outlook?.outOfReach);
  const totals = leagueTotals(planInput);
  const preview = nextMonthPreview(
    players,
    me,
    (p) => (banned && p.id === me.id ? 'blocked' : statusOf(p)),
    newMemberIds,
  );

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

  const signUpAgain = myStatus === 'blocked' && season && !frozen && !activeMemberIds?.has(me.id);
  const lead = participationText({
    status: myStatus,
    inCurrentLeague: activeMemberIds?.has(me.id),
    season,
    nextMonth,
  });

  return (
    <div className="space-y-4">
      {signUpAgain && (
        <SignUpAgain nextMonth={nextMonth} until={formatDay(deadline)} busy={busy} onJoin={() => setAsking('active')} />
      )}
      {signUpAgain && asking && (
        <ParticipationConfirm
          target={asking}
          nextMonth={nextMonth}
          inCurrentLeague={false}
          busy={busy}
          onConfirm={changeStatus}
          onCancel={() => setAsking(null)}
        />
      )}
      {signUpAgain && error && <Notice tone="error">{error}</Notice>}
      {!banned && !signUpAgain && (
        <Card className="space-y-3">
          <div className="text-xs font-black tracking-wide text-[#DE754B] uppercase">
            Deine Teilnahme im {nextMonth}
          </div>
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
              <p className="mt-3 text-center text-xs text-[#8E95A2]">
                {frozen ? (
                  closedText({ started: Boolean(season), nextMonth })
                ) : (
                  <SignUpUntil paused={paused} deadline={deadline} now={now} />
                )}
              </p>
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
        </Card>
      )}
      {!season && (
        <StartOutlook players={planInput.players} meId={me.id} month={nextMonth} onSelectMember={onSelectMember} />
      )}

      <OwnOutlook
        outlook={outlook}
        month={season && monthName(season.month)}
        nextMonth={nextMonth}
        monthAfter={season && monthName(season.month, 2)}
        onSelectMember={onSelectMember}
      />

      {season && phase === 'open' && !paused && (
        <OutlookTeaser month={nextMonth} from={season.deadlines.planningFrom} now={now} />
      )}

      <MonthPreview
        me={me}
        preview={preview}
        nextMonth={nextMonth}
        // Nach dem Anmeldeschluss wäre die Einladung ein Widerspruch zu „geschlossen“
        inviteHref={myStatus === 'excluded' || frozen ? null : inviteLink({ season, nextMonth, now })}
        totals={totals}
        registered={!paused && !banned}
        onSelectMember={onSelectMember}
      />
    </div>
  );
}
