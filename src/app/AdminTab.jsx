import { useEffect, useState } from 'react';
import { resetResult, triggerRollover, undoLastRollover } from '../backend/actions';
import { backendConfig } from '../backend/config';
import { previewMonth } from '../backend/groupPreview';
import { monthLabel } from '../backend/mapping';
import { loadLastOnline } from '../backend/memberActivity';
import { zurichParts } from '../rules/deadlines';
import { AdminMembers } from './AdminMembers';
import { GroupPreview } from './GroupPreview';
import { ListRow, RowList } from './ListRow';
import { monthName } from './MonthTab';
import { RequiredGames } from './RequiredGames';
import { Button, Card, Notice } from './ui';

/** Eine angefochtene Partie, über der ein Admin entscheidet. */
function DisputedMatch({ match: m, playersById, onDecide, onChanged, onMessage }) {
  const [busy, setBusy] = useState(false);
  const name = (id) => playersById[id]?.nickname || 'Ehemaliges Mitglied';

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
      <p className="mt-3 text-center text-xs text-[#8E95A2]">
        Angefochten von {name(m.disputedBy)}.{' '}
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
      {!backendConfig.isDevProject && (
        <p className="text-xs text-[#9CA3AF]">
          Ist der vorherige Monat schon vorbei, schliesst ihn der automatische Wechsel innerhalb einer Stunde wieder ab.
        </p>
      )}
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

/** Startmonat anlegen oder den laufenden Monat von Hand abschliessen. */
function useRollover({ activeSeason, onChanged, onMessage }) {
  const [busy, setBusy] = useState(false);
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
          tone: 'info',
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
    }
  };

  return { busy, early, run };
}

function StartMonth({ activeCount, rollover: { busy, run }, children }) {
  const { year, month } = zurichParts(new Date());
  return (
    <Card>
      <h2 className="text-xl font-black text-[#F4ECC2]">Startmonat</h2>
      <p className="mt-1 mb-4 text-xs leading-relaxed text-[#9CA3AF]">
        {activeCount} Leute sind angemeldet. «Startmonat anlegen» teilt sie in Ligen ein und erstellt den Spielplan für
        den laufenden Monat, heute also für {monthLabel(`${year}-${month}`)}.
      </p>
      <Button className="mb-3 w-full" onClick={run} disabled={busy || activeCount < 3}>
        {busy ? 'Läuft …' : 'Startmonat anlegen'}
      </Button>
      {activeCount < 3 && <p className="mb-3 text-xs text-[#8E95A2]">Dafür braucht es mindestens 3 Mitglieder.</p>}
      <RowList>{children}</RowList>
    </Card>
  );
}

function RunningMonth({ activeSeason, rollover: { busy, early, run }, onChanged, onMessage, children }) {
  const [open, setOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  return (
    <Card>
      <h2 className="text-xl font-black text-[#F4ECC2]">{activeSeason.label}</h2>
      <p className="mt-1 mb-4 text-xs text-[#9CA3AF]">
        Der {monthName(previewMonth(activeSeason))} startet automatisch am 1. um 00:00.
      </p>
      <RowList>
        {children}
        <ListRow label="Monatswechsel" value="von Hand" aria-expanded={open} onClick={() => setOpen((v) => !v)} />
        {open && (
          <div className="space-y-3 p-4">
            <p className="text-xs leading-relaxed text-[#9CA3AF]">
              {early
                ? 'Testversion: Hier kannst du den Monat vorzeitig abschliessen und so mehrere Monate durchspielen.'
                : 'Nur nötig, falls der automatische Wechsel nicht gelaufen ist.'}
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
      </RowList>
    </Card>
  );
}

function ViewSwitch({ view, onChange, memberCount }) {
  const views = [
    { id: 'month', label: 'Monat' },
    { id: 'members', label: `Mitglieder ${memberCount}` },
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
  activeMemberIds,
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
  const shared = { me, players, onChanged, onSelectMember };

  const rows = (
    <>
      <RequiredGames {...shared} activeSeason={activeSeason} lastOnline={lastOnline} />
      <GroupPreview {...shared} activeSeason={activeSeason} />
    </>
  );

  return (
    <div className="space-y-4">
      <ViewSwitch
        view={view}
        memberCount={players.length}
        onChange={(next) => {
          setMessage({ tone: '', text: '' });
          setView(next);
        }}
      />
      {message.text && <Notice tone={message.tone}>{message.text}</Notice>}

      {view === 'members' && <AdminMembers {...shared} activeMemberIds={activeMemberIds} lastOnline={lastOnline} />}
      {view === 'month' && (
        <>
          {disputedMatches.map((m) => (
            <DisputedMatch
              key={m.id}
              match={m}
              playersById={playersById}
              onDecide={onDecide}
              onChanged={onChanged}
              onMessage={setMessage}
            />
          ))}
          {activeSeason ? (
            <RunningMonth activeSeason={activeSeason} rollover={rollover} onChanged={onChanged} onMessage={setMessage}>
              {rows}
            </RunningMonth>
          ) : (
            <StartMonth activeCount={players.filter((p) => p.status === 'active').length} rollover={rollover}>
              {rows}
            </StartMonth>
          )}
        </>
      )}
    </div>
  );
}
