import { useState } from 'react';
import { CloseButton } from '../../components/CloseButton';
import { PlayerAvatar } from '../../components/PlayerAvatar';

export function RecordLeagueMatchModal({
  match,
  player1,
  player2,
  onSave,
  onClose,
  // Optional (neue App): bei neuen Resultaten nichts vorauswählen, damit niemand aus Versehen speichert;
  // die Auswahl ist im Orange der App statt grün mit Pokal
  requireChoice = false,
  // Optional (neue App, Admins): „Forfait“ als vierte Möglichkeit, dann hat die andere Person 3:0 gewonnen
  allowForfeit = false,
  // Optional (neue App): selbst Forfait geben, klein unter dem Speichern
  onForfeit,
  // Optional (neue App): läuft das Speichern gerade, und was schiefging
  busy = false,
  error = '',
}) {
  const startEmpty = requireChoice && match.score1 === null;
  const initialWinner = match.score1 !== null && match.score2 !== null && match.score2 > match.score1 ? 'p2' : 'p1';

  const initialPreset = (() => {
    if (allowForfeit && match.forfeitBy) return 'Forfait';
    if (match.score1 === null || match.score2 === null) return '3:1';
    const high = Math.max(match.score1, match.score2);
    const low = Math.min(match.score1, match.score2);
    const combo = `${high}:${low}`;
    return ['3:0', '3:1', '3:2'].includes(combo) ? combo : '3:1';
  })();

  const [winnerSide, setWinnerSide] = useState(startEmpty ? null : initialWinner);
  const [scorePreset, setScorePreset] = useState(startEmpty ? null : initialPreset);

  const winnerClass = requireChoice
    ? 'border border-[#DE754B] bg-[#DE754B] text-[#060708]'
    : 'bg-emerald-500 text-[#0F1012] shadow-lg shadow-emerald-500/20';
  const texts = requireChoice
    ? {
        title: 'Resultat eintragen',
        winner: 'Wer hat gewonnen?',
        score: 'Wie ging es aus?',
        save: 'Resultat speichern',
      }
    : {
        title: 'Liga-Resultat schnell eintragen',
        winner: '1. Gewinner antippen',
        score: '2. Satzergebnis wählen (Best of 5)',
        save: 'Resultat speichern ✓',
      };
  const complete = Boolean(winnerSide && scorePreset);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!complete || busy) return;
    const forfeit = scorePreset === 'Forfait';
    const [winSets, loseSets] = (forfeit ? '3:0' : scorePreset).split(':').map(Number);
    const finalScore1 = winnerSide === 'p1' ? winSets : loseSets;
    const finalScore2 = winnerSide === 'p1' ? loseSets : winSets;
    const loserId = winnerSide === 'p1' ? match.player2Id : match.player1Id;
    onSave(match.id, finalScore1, finalScore2, forfeit ? loserId : null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-3 sm:items-center">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md space-y-3.5 rounded-2xl border border-[#DE754B]/45 bg-[#181A1E] p-4 shadow-2xl"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-black text-[#F4ECC2]">{texts.title}</h3>
          {requireChoice ? (
            <CloseButton onClick={onClose} />
          ) : (
            <button type="button" onClick={onClose} className="text-xs font-bold text-[#8E95A2]">
              ✕
            </button>
          )}
        </div>

        <div>
          <label className="mb-1.5 block text-[11px] font-semibold text-[#8E95A2]">{texts.winner}</label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              aria-pressed={winnerSide === 'p1'}
              onClick={() => setWinnerSide('p1')}
              className={`flex items-center justify-center gap-2 rounded-xl px-3 py-3 text-xs font-black transition ${
                winnerSide === 'p1'
                  ? winnerClass
                  : 'border border-[#2E323B] bg-[#131417] text-[#9CA3AF] hover:text-[#F3F4F6]'
              }`}
            >
              <PlayerAvatar player={player1} sizeClass="h-6 w-6 text-[10px]" />
              <span className="truncate">{player1?.nickname}</span>
              {winnerSide === 'p1' && !requireChoice && <span>🏆</span>}
            </button>

            <button
              type="button"
              aria-pressed={winnerSide === 'p2'}
              onClick={() => setWinnerSide('p2')}
              className={`flex items-center justify-center gap-2 rounded-xl px-3 py-3 text-xs font-black transition ${
                winnerSide === 'p2'
                  ? winnerClass
                  : 'border border-[#2E323B] bg-[#131417] text-[#9CA3AF] hover:text-[#F3F4F6]'
              }`}
            >
              <PlayerAvatar player={player2} sizeClass="h-6 w-6 text-[10px]" />
              <span className="truncate">{player2?.nickname}</span>
              {winnerSide === 'p2' && !requireChoice && <span>🏆</span>}
            </button>
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-[11px] font-semibold text-[#8E95A2]">{texts.score}</label>
          <div className={`grid gap-2 ${allowForfeit ? 'grid-cols-4' : 'grid-cols-3'}`}>
            {['3:0', '3:1', '3:2', ...(allowForfeit ? ['Forfait'] : [])].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setScorePreset(preset)}
                className={`rounded-xl py-2.5 font-black transition ${preset === 'Forfait' ? 'text-xs' : 'text-sm tracking-wider'} ${
                  scorePreset === preset
                    ? 'bg-[#DE754B] text-[#060708] shadow-md'
                    : 'border border-[#2E323B] bg-[#131417] text-[#9CA3AF] hover:text-[#F3F4F6]'
                }`}
              >
                {preset}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <p
            role="alert"
            className="rounded-xl border border-[#DE754B] bg-[#291711] px-4 py-3 text-sm font-bold text-[#F4ECC2]"
          >
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={!complete || busy}
          className="w-full rounded-xl bg-[#DE754B] py-2.5 text-xs font-black text-[#060708] disabled:cursor-not-allowed disabled:bg-[#252830] disabled:text-[#9CA3AF]"
        >
          {busy ? 'Speichern …' : texts.save}
        </button>
        {onForfeit && (
          <p className="text-center text-xs text-[#8E95A2]">
            Kannst du nicht spielen?{' '}
            <button
              type="button"
              onClick={onForfeit}
              disabled={busy}
              className="py-1.5 font-bold text-[#D1D5DB] underline underline-offset-2"
            >
              Forfait geben
            </button>
          </p>
        )}
      </form>
    </div>
  );
}
