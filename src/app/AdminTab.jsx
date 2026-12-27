import { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import { resetResult, triggerRollover, undoLastRollover } from '../backend/actions';
import { backendConfig } from '../backend/config';
import { previewMonth, startReached } from '../backend/groupPreview';
import { loadLastOnline } from '../backend/memberActivity';
import { rolloverDelay, startedToday } from '../backend/monthOverview';
import { useRunningMonth } from '../backend/useRunningMonth';
import { AdminMembers } from './AdminMembers';
import { GroupMessage } from './GroupMessage';
import { GroupPreview } from './GroupPreview';
import { ListRow, RowList } from './ListRow';
import { MonthProgress } from './MonthProgress';
import { monthName } from './MonthTab';
import { NextMonthBans } from './NextMonthBans';
import { NotOnline } from './NotOnline';
import { Button, Card, Notice } from './ui';

/** Eine Partie, bei der sich die beiden nicht einig sind. Bei der eigenen entscheidet ein anderer Admin. */
function DisputedMatch({ match: m, me, playersById, onDecide, onChanged, onMessage }) {
  const [busy, setBusy] = useState(false);
  const name = (id) => playersById[id]?.nickname || 'Ehemaliges Mitglied';
  const isOwn = [m.player1Id, m.player2Id].includes(me.id);

  const reset = async () => {
    setBusy(true);
    try {
      await resetResult(m.id);
      onMessage({ tone: 'info', text: 'Resultat zurückgesetzt, die Partie ist wieder offen' });
      onChanged();
    } catch (error) {
      onMessage({ tone: 'error', text: error.message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="rounded-2xl border border-[#DE754B]/70 bg-[#181A1E] p-4">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-sm font-black text-[#F3F4F6]">Welches Resultat stimmt?</h2>
        <span className="text-xs text-[#8E95A2]">{m.seasonLabel}</span>
      </div>
      <div className="my-4 flex items-center gap-4 text-[15px] font-bold text-[#F3F4F6]">
        <span className="min-w-0 flex-1 truncate text-right">{name(m.player1Id)}</span>
        <span className="rounded-xl border border-[#2B2F37] bg-[#0C0D10] px-4 py-2 font-black whitespace-nowrap text-[#F4ECC2]">
          {m.score1} : {m.score2}
        </span>
        <span className="min-w-0 flex-1 truncate">{name(m.player2Id)}</span>
      </div>
      {isOwn ? (
        <p className="text-center text-xs font-bold text-[#F4ECC2]">Dein Spiel, ein anderer Admin entscheidet.</p>
      ) : (
        <div className="flex gap-2">
          {m.seasonActive && (
            <Button variant="secondary" className="flex-1" disabled={busy} onClick={reset}>
              Zurücksetzen
            </Button>
          )}
          <Button className="flex-1" onClick={() => onDecide(m)}>
            Entscheiden
          </Button>
        </div>
      )}
      <p className="mt-3 text-center text-xs text-[#8E95A2]">
        {name(m.enteredBy)} sagt {m.score1}:{m.score2}, {name(m.disputedBy)} ist nicht einverstanden
        {m.previousScore1 !== null && ` (zuerst ${m.previousScore1}:${m.previousScore2})`}.{' '}
        {m.seasonActive
          ? 'Ohne Entscheid zählt beim Monatswechsel dieses Resultat.'
          : 'Der Monat ist vorbei, der Entscheid ändert nur noch die Tabelle.'}
      </p>
    </section>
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
        tone: 'info',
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
        className="text-xs font-bold text-[#8E95A2] underline hover:text-[#F4ECC2]"
      >
        Letzten Monatswechsel rückgängig machen
      </button>
    );
  }
  return (
    <div className="space-y-3 rounded-xl border border-[#DE754B]/60 p-3">
      <p className="text-xs leading-relaxed text-[#E5E7EB]">
        <strong>Achtung:</strong> {activeSeason.label} wird gelöscht, mit allen Ligen und allen dort schon eingetragenen
        Resultaten. Der vorherige Monat wird wieder geöffnet, automatische Pausen werden aufgehoben. Das lässt sich
        nicht rückgängig machen.
      </p>
      <div className="flex flex-wrap gap-2">
        <Button onClick={undo} disabled={busy}>
          {busy ? 'Läuft …' : `Ja, ${activeSeason.label} löschen`}
        </Button>
        <Button variant="secondary" onClick={() => setConfirming(false)} disabled={busy}>
          Abbrechen
        </Button>
      </div>
    </div>
  );
}

/** Startmonat anlegen; in der Testversion auch den laufenden Monat vorzeitig abschliessen. */
function useRollover({ activeSeason, onChanged, onMessage }) {
  const [busy, setBusy] = useState(false);

  const run = async () => {
    setBusy(true);
    onMessage({ tone: '', text: '' });
    try {
      const result = await triggerRollover({
        force: Boolean(activeSeason) && backendConfig.isDevProject,
      });
      // Beim Startmonat sagt schon RolloverDone, dass es geklappt hat
      if (result.status === 'done' && result.kind !== 'start') {
        onMessage({
          tone: 'info',
          text:
            `Neuer Monat gestartet: ${result.players} Spieler in ${result.leagues} Ligen · ` +
            `${result.promoted} Auf-, ${result.relegated} Absteiger, ${result.autoPaused} gesperrt (Pflichtspiele nicht erreicht)`,
        });
      } else if (result.status === 'not_due') {
        onMessage({
          tone: 'info',
          text: 'Der Monat ist noch nicht vorbei. Der Wechsel läuft automatisch am 1. um 00:00.',
        });
      } else if (result.status !== 'done') {
        onMessage({ tone: 'info', text: result.reason || 'Nichts zu tun' });
      }
      onChanged();
    } catch (error) {
      onMessage({ tone: 'error', text: error.message });
    } finally {
      setBusy(false);
    }
  };

  return { busy, run };
}

/** Vor der ersten Runde. Der Knopf erscheint erst, wenn der Startmonat begonnen hat (Testversion: immer). */
function StartMonth({ activeCount, rollover: { busy, run }, children }) {
  const month = previewMonth(null);
  const ready = backendConfig.isDevProject || startReached();
  return (
    <Card>
      <h2 className="text-xl font-black text-[#F4ECC2]">Start im {monthName(month)}</h2>
      <p className="mt-1 mb-4 text-xs leading-relaxed text-[#9CA3AF]">
        {activeCount} Leute sind angemeldet.{' '}
        {ready
          ? '«Startmonat anlegen» teilt sie in Ligen ein und erstellt den Spielplan.'
          : `Ab dem 1. ${monthName(month)}, 00:00 legst du hier den Startmonat an.`}
      </p>
      {ready && (
        <Button className="mb-3 w-full" onClick={run} disabled={busy || activeCount < 3}>
          {busy ? 'Läuft …' : 'Startmonat anlegen'}
        </Button>
      )}
      {activeCount < 3 && <p className="mb-3 text-xs text-[#8E95A2]">Dafür braucht es mindestens 3 Mitglieder.</p>}
      <RowList>{children}</RowList>
    </Card>
  );
}

/** Nur in der Testversion: Monat vorzeitig abschliessen oder den letzten Wechsel rückgängig machen. */
function TestRollover({ activeSeason, rollover: { busy, run }, onChanged, onMessage }) {
  const [open, setOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  return (
    <>
      <ListRow label="Monatswechsel" value="testen" aria-expanded={open} onClick={() => setOpen((v) => !v)} />
      {open && (
        <div className="space-y-3 p-4">
          <p className="text-xs leading-relaxed text-[#9CA3AF]">
            Nur in der Testversion: So kannst du mehrere Monate hintereinander durchspielen.
          </p>
          {confirming ? (
            <div className="flex gap-2">
              <Button variant="secondary" className="flex-1" onClick={() => setConfirming(false)} disabled={busy}>
                Abbrechen
              </Button>
              <Button className="flex-1" onClick={() => run().then(() => setConfirming(false))} disabled={busy}>
                {busy ? 'Läuft …' : 'Abschliessen'}
              </Button>
            </div>
          ) : (
            <Button variant="secondary" className="w-full" onClick={() => setConfirming(true)}>
              {activeSeason.label} abschliessen
            </Button>
          )}
          <UndoRollover activeSeason={activeSeason} onChanged={onChanged} onMessage={onMessage} />
        </div>
      )}
    </>
  );
}

/** Der Monat ist vorbei, aber der neue hat noch nicht begonnen. */
function RolloverNotice({ delay, nextMonth }) {
  if (delay === 'pending')
    return <Notice>Der {nextMonth} startet gerade. Das dauert meist nur ein paar Minuten.</Notice>;
  return (
    <section role="alert" className="rounded-2xl border border-[#DE754B] bg-[#291711] p-4">
      <h2 className="text-sm font-black text-[#F4ECC2]">Der {nextMonth} ist nicht gestartet</h2>
      <p className="mt-1 text-xs leading-relaxed text-[#E5E7EB]">
        Der Wechsel hätte am 1. um 00:00 laufen sollen. Bitte sag Zizou Bescheid. Es geht nichts verloren, die App
        versucht es jede Stunde wieder.
      </p>
    </section>
  );
}

const startFormatter = new Intl.DateTimeFormat('de-CH', {
  timeZone: 'Europe/Zurich',
  day: 'numeric',
  month: 'long',
  hour: '2-digit',
  minute: '2-digit',
});

/** Der Wechsel hat geklappt. Den ersten Monat startet ein Admin von Hand, darum heisst es dort anders. */
function RolloverDone({ activeSeason, isFirstMonth }) {
  return (
    <section className="flex items-center gap-3 rounded-xl border border-[#24272D] bg-[#181A1E] px-4 py-3.5">
      <span
        aria-hidden="true"
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#DE754B] text-[#060708]"
      >
        <Check className="h-4 w-4" strokeWidth={3.5} />
      </span>
      <div>
        <h2 className="text-sm font-bold text-[#F3F4F6]">
          {isFirstMonth ? `Der ${monthName(activeSeason.month)} ist gestartet` : 'Der Monatswechsel hat geklappt'}
        </h2>
        <p className="mt-0.5 text-xs text-[#9CA3AF]">{startFormatter.format(activeSeason.createdAt)}</p>
      </div>
    </section>
  );
}

function Count({ value, label }) {
  return (
    <p className="flex items-baseline gap-2">
      <b className="text-3xl leading-none font-black text-[#F4ECC2] tabular-nums">{value}</b>
      <span className="text-sm font-bold text-[#8E95A2]">{label}</span>
    </p>
  );
}

/** Der laufende Monat: wie viele spielen, darunter der Stand und die Zeilen. */
function RunningMonth({ people, leagues, children }) {
  return (
    <RowList>
      <div className="grid grid-cols-2 px-3 py-4 min-[360px]:px-4">
        <Count value={people} label="Leute" />
        <Count value={leagues} label={leagues === 1 ? 'Liga' : 'Ligen'} />
      </div>
      {children}
    </RowList>
  );
}

function ViewSwitch({ view, onChange, month, playingCount, memberCount }) {
  const views = [
    { id: 'month', label: `${month} (${playingCount})` },
    { id: 'members', label: `Mitglieder (${memberCount})` },
  ];
  return (
    <div className="flex gap-1 rounded-xl border border-[#24272D] bg-[#0C0D10] p-1">
      {views.map(({ id, label }) => (
        <button
          key={id}
          type="button"
          aria-pressed={view === id}
          onClick={() => onChange(id)}
          className={`flex-1 rounded-lg py-2.5 text-xs font-bold transition ${
            view === id ? 'bg-[#24272D] text-[#F4ECC2]' : 'text-[#9CA3AF] hover:text-[#F4ECC2]'
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

export function AdminTab({
  me,
  players,
  playersById,
  activeSeason,
  isFirstMonth,
  activeMemberIds,
  newMemberIds,
  activeLeagues,
  disputedMatches = [],
  onDecide,
  onChanged,
  onSelectMember,
}) {
  const [view, setView] = useState('month');
  const [message, setMessage] = useState({ tone: '', text: '' });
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
  const rollover = useRollover({ activeSeason, onChanged, onMessage: setMessage });
  const running = useRunningMonth(activeSeason?.id, players);
  const delay = activeSeason && rolloverDelay(activeSeason);
  // Vor dem ersten Monat, wer angemeldet ist
  const playingCount = activeSeason ? activeMemberIds.size : players.filter((p) => p.status === 'active').length;
  const shared = { me, players, onChanged, onSelectMember };

  const rows = (
    <>
      {activeSeason && (
        <MonthProgress
          running={running}
          month={monthName(activeSeason.month)}
          playersById={playersById}
          onSelectMember={onSelectMember}
        />
      )}
      <NotOnline {...shared} activeSeason={activeSeason} activeMemberIds={activeMemberIds} lastOnline={lastOnline} />
      <NextMonthBans
        {...shared}
        activeSeason={activeSeason}
        running={running}
        activeMemberIds={activeMemberIds}
        lastOnline={lastOnline}
      />
      <GroupPreview {...shared} activeSeason={activeSeason} />
    </>
  );

  return (
    <div className="space-y-4">
      <ViewSwitch
        view={view}
        month={monthName(activeSeason?.month ?? previewMonth(null))}
        playingCount={playingCount}
        memberCount={players.length}
        onChange={(next) => {
          setMessage({ tone: '', text: '' });
          setView(next);
        }}
      />
      {message.text && <Notice tone={message.tone}>{message.text}</Notice>}

      {view === 'members' && (
        <AdminMembers
          {...shared}
          activeMemberIds={activeMemberIds}
          newMemberIds={newMemberIds}
          lastOnline={lastOnline}
        />
      )}
      {view === 'month' && (
        <>
          {delay && <RolloverNotice delay={delay} nextMonth={monthName(previewMonth(activeSeason))} />}
          {activeSeason && !delay && startedToday(activeSeason) && (
            <RolloverDone activeSeason={activeSeason} isFirstMonth={isFirstMonth} />
          )}
          {!delay && <GroupMessage activeSeason={activeSeason} />}
          {disputedMatches.map((m) => (
            <DisputedMatch
              key={m.id}
              match={m}
              me={me}
              playersById={playersById}
              onDecide={onDecide}
              onChanged={onChanged}
              onMessage={setMessage}
            />
          ))}
          {activeSeason ? (
            <RunningMonth people={playingCount} leagues={activeLeagues.length}>
              {rows}
              {backendConfig.isDevProject && (
                <TestRollover
                  activeSeason={activeSeason}
                  rollover={rollover}
                  onChanged={onChanged}
                  onMessage={setMessage}
                />
              )}
            </RunningMonth>
          ) : (
            <StartMonth activeCount={playingCount} rollover={rollover}>
              {rows}
            </StartMonth>
          )}
        </>
      )}
    </div>
  );
}
