import { shortLevel } from './shortLevel';
import { ZoomableAvatar } from './AvatarZoom';
import { nameLink } from './nameLink';
import { Badge, CardRows, WhatsAppLink, useCardData } from './PlayerCard';
import { RecentGames } from './RecentGames';

/**
 * Player Card der gesuchten Person, kompakt im Suchergebnis. Liga und Resultate des Monats stehen darunter, darum fehlen
 * Platz und letzte Spiele. tag und note: wer in keiner Liga ist; dort stehen dafür die letzten Spiele hier.
 * Der Name öffnet die ganze Player Card.
 */
export function FoundCard({ player, me, playersById, tag, note, onSelectMember, ...data }) {
  const card = useCardData({ player, me, playersById, ...data });
  const { stats, league, place, isMe } = card;
  return (
    <section className="space-y-3.5 rounded-3xl border border-[#24272D] bg-[#181A1E] p-3.5">
      <div className="flex items-center gap-3.5">
        <ZoomableAvatar player={player} ringClass="ring-[#181A1E]" sizeClass="h-[72px] w-[72px] text-2xl" />
        <div className="min-w-0 flex-1">
          <h2>
            <button
              type="button"
              onClick={() => onSelectMember(player.id)}
              className={`max-w-full truncate text-lg leading-6 font-black text-[#F3F4F6] ${nameLink}`}
            >
              {player.nickname}
            </button>
          </h2>
          <div className="mt-1.5 flex flex-wrap gap-2">
            {(tag || place) && (
              <Badge small quiet={!league}>
                {tag || place}
              </Badge>
            )}
            <Badge small>{shortLevel(player.sttClass)}</Badge>
          </div>
        </div>
      </div>
      {note && <p className="text-sm font-semibold text-[#DE754B]">{note}</p>}
      {!stats && <p className="py-4 text-center text-xs text-[#8E95A2]">Lädt …</p>}
      {stats && <CardRows card={card} me={me} player={player} withPlace={false} />}
      {stats && note && stats.recent.length > 0 && (
        <RecentGames games={stats.recent} playersById={playersById} onSelectPlayer={onSelectMember} />
      )}
      {!isMe && <WhatsAppLink card={card} me={me} player={player} />}
    </section>
  );
}
