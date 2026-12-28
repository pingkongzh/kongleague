import { PlayerAvatar } from '../components/PlayerAvatar';
import { WhatsAppIcon } from '../components/WhatsApp';
import { buildWhatsAppLink, getContextWhatsAppMessage } from '../lib/whatsapp';
import { monthName } from './MonthTab';
import { nameLink } from './nameLink';

/**
 * „Meine Spiele“: die eigenen Partien ohne Resultat. Pro Zeile nur das Gegenüber, denn man selbst
 * spielt ja immer mit; ein Tipp auf Bild oder Name öffnet die Player Card.
 * Monat und Frist stehen nicht hier: der Monat ist im Kopf der App, die Frist ab dem 20. in der Box darüber.
 * children: darunter die gespielten, zusammen in einer Box (OwnResults).
 * canArrange: false, sobald keine Resultate mehr möglich sind, dann ohne WhatsApp.
 */
export function OpenGames({ season, me, playersById, describeMatch, canArrange, onRecord, onSelectMember, children }) {
  const league = season.leagues.find((l) => l.playerIds.includes(me.id));
  const open = season.matches.filter(
    (m) => (m.player1Id === me.id || m.player2Id === me.id) && (m.score1 === null || m.score2 === null),
  );
  const month = monthName(season.month);
  return (
    <section className="space-y-3">
      <div className="flex items-baseline justify-between gap-3 px-0.5 pt-1.5">
        <h2 className="text-lg leading-6 font-bold text-[#F3F4F6]">Deine Spiele</h2>
        <span className="shrink-0 text-[13px] text-[#8E95A2]">{league?.name}</span>
      </div>
      {open.map((m) => {
        const opponent = playersById[m.player1Id === me.id ? m.player2Id : m.player1Id];
        const st = describeMatch(m);
        return (
          <div
            key={m.id}
            className="flex min-h-17 items-center gap-2.5 rounded-2xl border border-[#24272D] bg-[#181A1E] px-3.5 py-2"
          >
            <button
              type="button"
              disabled={!opponent}
              onClick={() => onSelectMember(opponent.id)}
              className="flex min-w-0 flex-1 items-center gap-3 text-left"
            >
              <PlayerAvatar player={opponent} sizeClass="h-11 w-11 text-sm" />
              <span className="min-w-0">
                <span
                  className={`line-clamp-2 text-base leading-5 font-semibold break-words text-[#F3F4F6] ${opponent ? nameLink : ''}`}
                >
                  {opponent?.nickname || 'Ehemaliges Mitglied'}
                </span>
                <span className="block text-xs text-[#8E95A2]">{opponent?.sttClass}</span>
              </span>
            </button>
            {canArrange && opponent && (
              <a
                href={buildWhatsAppLink(
                  opponent.phone,
                  getContextWhatsAppMessage('card_match', me, opponent, { month }),
                )}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`WhatsApp an ${opponent.nickname}`}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#252830] text-[#DE754B] transition hover:bg-[#2F333C]"
              >
                <WhatsAppIcon className="h-5 w-5" />
              </a>
            )}
            {st.canRecord ? (
              <button
                type="button"
                onClick={() => onRecord(m)}
                className="h-10 shrink-0 rounded-lg bg-[#252830] px-3.5 text-xs font-black text-[#F4ECC2] transition hover:bg-[#2F333C]"
              >
                {st.recordLabel}
              </button>
            ) : (
              <span className="shrink-0 text-xs text-[#8E95A2]">{st.label}</span>
            )}
          </div>
        );
      })}
      {children}
    </section>
  );
}
