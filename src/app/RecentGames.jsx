/** Gegner, unterstrichen wie überall, wo ein Tipp die Spielerkarte öffnet. */
function Opponent({ player, onSelect }) {
  if (!player) return <span className="truncate py-2.5 font-medium text-[#9CA3AF]">Ehemaliges Mitglied</span>;
  return (
    <button
      type="button"
      onClick={() => onSelect(player.id)}
      className="max-w-full justify-self-start truncate py-2.5 text-left font-extrabold text-[#F3F4F6] underline decoration-[#DE754B]/45 underline-offset-2"
    >
      {player.nickname}
    </button>
  );
}

/** Spielerkarte: die letzten Liga-Spiele, im Stil der Zeilen in „Meine Spiele“. Gewonnen ist hell, verloren grau. */
export function RecentGames({ games, playersById, onSelectPlayer }) {
  return (
    <section className="space-y-2">
      <h4 className="text-xs font-bold text-[#9CA3AF]">Letzte Liga-Spiele</h4>
      <div className="divide-y divide-[#24272D] rounded-xl border border-[#24272D] bg-[#0C0D10] px-4 text-[13px]">
        {games.length === 0 && <p className="py-2.5 text-xs text-[#8E95A2]">Noch keine Spiele.</p>}
        {games.map((g) => (
          <div key={g.id} className="grid grid-cols-[3.75rem_1fr_auto] items-center gap-2">
            <span className="text-[10px] whitespace-nowrap text-[#8E95A2]">{g.seasonLabel.split(' ')[0]}</span>
            <Opponent player={playersById[g.opponentId]} onSelect={onSelectPlayer} />
            <span
              className={`font-black whitespace-nowrap tabular-nums ${g.won ? 'text-[#F4ECC2]' : 'text-[#8E95A2]'}`}
            >
              {g.forfeit ? (
                <span className="mr-2 text-[10px] font-medium text-[#8E95A2]">Forfait</span>
              ) : (
                <span className="sr-only">{g.won ? 'Sieg' : 'Niederlage'} </span>
              )}
              {g.score.replace(':', ' : ')}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
