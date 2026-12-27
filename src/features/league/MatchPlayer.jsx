import { PlayerAvatar } from '../../components/PlayerAvatar';
import { PlayerBadge } from '../../components/PlayerBadge';

/**
 * Neue App: Spieler einer Partie mit Profilbild, Nickname und Klassierung.
 * Beide Seiten sind gleich aufgebaut, damit Namen und Klassierung auf einer Höhe stehen.
 */
export function MatchPlayer({ player, season, onSelectMember, alignRight = false }) {
  if (!player) return null;
  const name = (
    <span className="max-w-full truncate text-sm font-extrabold text-[#F3F4F6] underline decoration-[#DE754B]/45 underline-offset-2">
      {player.nickname}
    </span>
  );
  return (
    <button
      type="button"
      onClick={() => onSelectMember?.(player.id)}
      className={`flex w-full min-w-0 items-center gap-2 text-left ${alignRight ? 'flex-row-reverse text-right' : ''}`}
    >
      <PlayerAvatar player={player} sizeClass="h-9 w-9 text-xs" />
      <span
        className={`flex min-w-0 flex-col gap-1 ${alignRight ? 'items-end' : 'items-start'}`}
      >
        {name}
        <PlayerBadge player={player} season={season} minimal />
      </span>
    </button>
  );
}
