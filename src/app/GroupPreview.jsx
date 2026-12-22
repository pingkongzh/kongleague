import { useEffect, useState } from 'react';
import { groupPreview, loadRunningMonth, previewMonth } from '../backend/groupPreview';
import { monthPhase } from '../rules/deadlines';
import { monthName } from './MonthTab';
import { NameList, Notice } from './ui';

function LeagueRow({ tier, ids, playersById, preview, onSelect }) {
  return (
    <li className="flex gap-3 py-2.5">
      <span className="w-12 shrink-0 text-[13px] font-extrabold text-[#F4ECC2]">Liga {tier}</span>
      <span className="flex min-w-0 flex-wrap gap-x-3 gap-y-1.5">
        {ids.map((id) => (
          <button
            key={id}
            type="button"
            onClick={() => onSelect?.(id)}
            className="flex max-w-full min-w-0 items-center gap-1.5 text-left text-[13px] font-bold text-[#F3F4F6]"
          >
            {preview.promoted.has(id) && (
              <span role="img" aria-label="steigt auf" className="text-[11px] font-black text-[#DE754B]">
                ↑
              </span>
            )}
            {preview.relegated.has(id) && (
              <span role="img" aria-label="steigt ab" className="text-[11px] font-black text-[#8E95A2]">
                ↓
              </span>
            )}
            <span className="truncate">{playersById[id]?.nickname}</span>
            {playersById[id]?.sttClass && (
              <span className="shrink-0 rounded bg-[#131417] px-1.5 py-0.5 text-[9px] font-semibold text-[#9CA3AF]">
                {playersById[id].sttClass}
              </span>
            )}
          </button>
        ))}
      </span>
    </li>
  );
}

function Names({ title, className, players, onSelect }) {
  if (players.length === 0) return null;
  return (
    <div>
      <div className={`text-xs font-bold ${className}`}>
        {title} ({players.length})
      </div>
      <NameList players={players} onSelect={onSelect} />
    </div>
  );
}

function provisionalText({ activeSeason, final }) {
  if (!activeSeason) return 'Provisorisch: An- und Abmeldungen ändern die Gruppen noch. Hier wird nichts angelegt.';
  if (final) return 'Provisorisch bis zum Monatswechsel am 1. um 00:00. Hier wird nichts angelegt.';
  return 'Provisorisch: Stand mit den Resultaten von jetzt. Hier wird nichts angelegt.';
}

/** Inhalt der Vorschau: So sähen die Ligen des kommenden Monats aus. Nur Anzeige. */
function PreviewContent({ players, activeSeason, onSelectMember }) {
  const [running, setRunning] = useState(null);
  const [error, setError] = useState('');
  const now = new Date();
  const seasonId = activeSeason?.id;
  // Vor dem 20. gibt es zu wenig Resultate für eine sinnvolle Vorschau
  const tooEarly = Boolean(activeSeason) && monthPhase(now, activeSeason.deadlines) === 'open';

  // players ist nach jedem Neuladen der App-Daten neu, die Vorschau lädt dann mit
  useEffect(() => {
    if (!seasonId || tooEarly) return undefined;
    let current = true;
    loadRunningMonth(seasonId, players)
      .then((data) => {
        if (!current) return;
        setRunning({ seasonId, ...data });
        setError('');
      })
      .catch((err) => current && setError(err.message));
    return () => {
      current = false;
    };
  }, [seasonId, tooEarly, players]);

  const ready = !activeSeason || running?.seasonId === seasonId;
  const preview = ready && !tooEarly ? groupPreview({ players, activeSeason, running: running ?? {}, now }) : null;
  const playersById = Object.fromEntries(players.map((p) => [p.id, p]));
  const count = preview?.leagues.flat().length;

  return (
    <div className="space-y-3">
      {tooEarly && (
        <p className="text-xs text-[#9CA3AF]">
          Ab dem 20. siehst du hier, wie die Gruppen aussehen könnten. Vorher gibt es noch zu wenig Resultate.
        </p>
      )}
      {error && <Notice tone="error">Die Vorschau konnte nicht geladen werden: {error}</Notice>}
      {!tooEarly && !preview && !error && <p className="text-xs text-[#9CA3AF]">Lädt …</p>}
      {preview && preview.leagues.length === 0 && (
        <p className="text-xs text-[#9CA3AF]">Noch keine Gruppen: Es braucht mindestens 3 angemeldete Mitglieder.</p>
      )}
      {preview && preview.leagues.length > 0 && (
        <>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl leading-none font-black text-[#F4ECC2]">{preview.leagues.length}</span>
            <span className="text-sm font-bold text-[#8E95A2]">
              {preview.leagues.length === 1 ? 'Liga' : 'Ligen'} mit {count} Leuten
            </span>
          </div>
          <p className="text-xs text-[#9CA3AF]">{provisionalText({ activeSeason, final: preview.final })}</p>
          {preview.promoted.size + preview.relegated.size > 0 && (
            <p className="text-[11px] text-[#9CA3AF]">
              <span className="font-black text-[#DE754B]">↑</span> steigt auf · <span className="font-black">↓</span>{' '}
              steigt ab
            </p>
          )}
          <ul className="divide-y divide-[#24272D] border-t border-[#24272D]">
            {preview.leagues.map((ids, i) => (
              <LeagueRow
                key={i}
                tier={i + 1}
                ids={ids}
                playersById={playersById}
                preview={preview}
                onSelect={onSelectMember}
              />
            ))}
          </ul>
        </>
      )}
      {preview && (
        <>
          <Names
            title={preview.final ? 'Pflichtspiele nicht erreicht, nicht eingeteilt' : 'Pflichtspiele fehlen noch'}
            className="text-[#F4ECC2]"
            players={preview.missingGames}
            onSelect={onSelectMember}
          />
          <Names title="Pausiert" className="text-[#BFD7F2]" players={preview.paused} onSelect={onSelectMember} />
        </>
      )}
    </div>
  );
}

/** Kleiner Knopf im Admin-Tab, der die Vorschau in einem eigenen Fenster öffnet. */
export function GroupPreview({ players, activeSeason, onSelectMember }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <>
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="rounded-full bg-[#14161A] px-3 py-2 text-xs font-bold text-[#9CA3AF] ring-1 ring-[#2B2F37] transition hover:text-[#F4ECC2]"
        >
          Gruppen-Vorschau <span aria-hidden="true">→</span>
        </button>
      </div>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-3 sm:items-center"
          onClick={close}
          role="presentation"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="group-preview-title"
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-[#24272D] bg-[#181A1E]"
          >
            <div className="sticky top-0 flex items-center justify-between bg-[#181A1E] py-1 pr-1 pl-4">
              <h2 id="group-preview-title" className="text-xs font-black tracking-wide text-[#DE754B] uppercase">
                Gruppen im {monthName(previewMonth(activeSeason))}
              </h2>
              <button type="button" onClick={close} className="h-11 w-11 text-[#8E95A2]" aria-label="Schliessen">
                ✕
              </button>
            </div>
            <div className="px-4 pb-4">
              <PreviewContent players={players} activeSeason={activeSeason} onSelectMember={onSelectMember} />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
