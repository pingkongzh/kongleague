import { getInitials } from '../lib/players';

export function PlayerAvatar({ player, sizeClass = 'h-8 w-8 text-xs', isConnectAccent = false }) {
  const ringClass = isConnectAccent
    ? 'ring-1 ring-[#6FB3A2]/55 bg-[#152420] text-[#A8D0B1]'
    : 'ring-1 ring-[#DE754B]/55 bg-[#291711] text-[#F4ECC2]';

  if (player?.avatarUrl) {
    return (
      <img
        src={player.avatarUrl}
        alt={player.nickname || 'Avatar'}
        className={`${sizeClass} shrink-0 rounded-full object-cover ${ringClass}`}
      />
    );
  }

  return (
    <div
      className={`${sizeClass} flex shrink-0 items-center justify-center rounded-full font-black ${ringClass}`}
    >
      {getInitials(player)}
    </div>
  );
}
