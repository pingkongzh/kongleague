import { getLanguageShortLabel } from '../lib/players';

export function PlayerBadge({ player, season, minimal = false }) {
  if (!player) return null;
  // Neue App: pro Spieler nur das Level (Liga steht einmal pro Karte)
  if (minimal) {
    return player.sttClass ? (
      <span className="rounded bg-[#131417] px-1.5 py-0.5 text-[9px] font-semibold text-[#9CA3AF]">
        {player.sttClass}
      </span>
    ) : null;
  }
  const league = season?.leagues?.find((l) => l.playerIds.includes(player.id));

  return (
    <div className="flex flex-wrap items-center gap-1">
      {league ? (
        <span className="rounded bg-[#2C1912] px-1.5 py-0.5 text-[9px] font-bold text-[#F4ECC2] ring-1 ring-[#DE754B]/40">
          {league.name}
        </span>
      ) : (
        <span className="rounded bg-[#202329] px-1.5 py-0.5 text-[9px] font-bold text-[#9CA3AF]">
          Ohne Liga
        </span>
      )}

      {player.sttClass && (
        <span className="rounded bg-[#131417] px-1.5 py-0.5 text-[9px] font-semibold text-[#9CA3AF]">
          {player.sttClass}
        </span>
      )}

      {player.playstyle && (
        <span className="rounded bg-[#131417] px-1.5 py-0.5 text-[9px] font-semibold text-[#F4ECC2]">
          {player.playstyle}
        </span>
      )}

      <span className="rounded bg-[#131417] px-1 py-0.5 text-[9px] font-bold text-[#A8D0B1]">
        {getLanguageShortLabel(player.language)}
      </span>
    </div>
  );
}
