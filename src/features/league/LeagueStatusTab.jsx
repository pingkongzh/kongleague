import { PlayerBadge } from '../../components/PlayerBadge';
import { WhatsAppActionButton } from '../../components/WhatsApp';
import { formatHallScheduleSummary } from '../../lib/players';
import { getContextWhatsAppMessage } from '../../lib/whatsapp';

export function LeagueStatusTab({
  season,
  currentUser,
  players,
  isCurrentUserPaused,
  onTogglePause,
  onOpenAddMember,
}) {
  const pausedPlayers = players.filter((p) => season.pausedPlayerIds.includes(p.id));

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-[#24272D] bg-[#181A1E] p-4">
        <div className="text-xs font-black tracking-wide text-[#DE754B] uppercase">
          Deine Monats-Teilnahme ({season.label})
        </div>
        <p className="mt-1.5 text-xs text-[#D1D5DB]">
          {isCurrentUserPaused
            ? 'Du bist aktuell für diesen Monat pausiert. Du kannst jederzeit für den nächsten Monat wieder einsteigen.'
            : 'Du spielst diesen Monat aktiv in der Liga mit.'}
        </p>

        <button
          type="button"
          onClick={onTogglePause}
          className={`mt-3 w-full rounded-xl py-2.5 text-xs font-black transition ${
            isCurrentUserPaused
              ? 'bg-[#DE754B] text-[#060708]'
              : 'bg-[#252830] text-[#F3F4F6] hover:bg-[#30343E]'
          }`}
        >
          {isCurrentUserPaused
            ? 'Jetzt wieder aktiv melden'
            : 'Diesen Monat pausieren (Abmelden)'}
        </button>
      </div>

      <div className="rounded-2xl border border-[#24272D] bg-[#181A1E] p-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-[#9CA3AF]">
            Pausierte Mitglieder ({pausedPlayers.length})
          </span>
          <button
            type="button"
            onClick={onOpenAddMember}
            className="text-xs font-bold text-[#DE754B] underline"
          >
            + Neues Mitglied
          </button>
        </div>

        <div className="mt-3 space-y-2">
          {pausedPlayers.map((p) => {
            const scheduleSummary = formatHallScheduleSummary(p);
            return (
              <div
                key={p.id}
                className="flex items-center justify-between gap-2 rounded-xl bg-[#131417] px-3 py-2"
              >
                <div className="min-w-0">
                  <div className="truncate text-xs font-bold text-[#F3F4F6]">
                    {p.nickname} ({p.firstName})
                  </div>
                  {scheduleSummary && (
                    <div className="truncate text-[10px] text-[#8E95A2]">
                      Halle: {scheduleSummary}
                    </div>
                  )}
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <PlayerBadge
                    player={p}
                    season={season}
                  />
                  {p.id !== currentUser.id && (
                    <WhatsAppActionButton
                      phone={p.phone}
                      message={getContextWhatsAppMessage('league_paused', currentUser, p)}
                      label=""
                      compact
                    />
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
