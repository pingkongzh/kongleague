import { Check } from 'lucide-react';
import { PlayerAvatar } from '../components/PlayerAvatar';
import { WhatsAppIcon } from '../components/WhatsApp';
import { buildWhatsAppLink, getContextWhatsAppMessage } from '../lib/whatsapp';
import { monthName } from './MonthTab';
import { nameLink } from './nameLink';
import { requiredStatus } from '../backend/requiredStatus';
import { shortLevel } from './shortLevel';

/**
 * Titel über den eigenen Spielen: zu Beginn „Deine 3 Spiele“, nach dem ersten „Noch 2 Spiele“, darunter
 * (note) wie viele davon Pflicht sind, am Ende die Bilanz ohne Forfaits, die eigens stehen. canPlay: es sind noch
 * Resultate möglich. missing: fehlende Pflichtspiele, null = nichts dazu schreiben. Nach eigenen Forfaits können es
 * mehr sein, als noch Spiele offen sind.
 * must: so viele Balken von links gehören zur Pflicht, 0 = nicht zeigen.
 */
export function gamesTitle({ season, meId, canPlay, missing = null }) {
  const mine = season.matches.filter((m) => m.player1Id === meId || m.player2Id === meId);
  const played = mine.filter((m) => m.score1 !== null && m.score2 !== null);
  const total = mine.length;
  const open = total - played.length;
  const real = played.filter((m) => !m.forfeitBy);
  const wins = real.filter((m) => m.score1 > m.score2 === (m.player1Id === meId)).length;
  const losses = real.length - wins;
  const forfeits = played.length - real.length;
  let title = `${played.length} von ${total} gespielt`;
  if (open === 0) title = missing > 0 ? 'Alles eingetragen' : 'Alles gespielt!';
  else if (canPlay && played.length === 0) title = total === 1 ? 'Dein Spiel' : `Deine ${total} Spiele`;
  else if (canPlay) title = `Noch ${open} ${open === 1 ? 'Spiel' : 'Spiele'}`;
  let note = '';
  let must = 0;
  if (missing > open) note = 'Pflichtspiele nicht mehr möglich';
  else if (open === 0) {
    note = `${wins} ${wins === 1 ? 'Sieg' : 'Siege'}, ${losses} ${losses === 1 ? 'Niederlage' : 'Niederlagen'}`;
    if (forfeits > 0) note += `, ${forfeits} ${forfeits === 1 ? 'Forfait' : 'Forfaits'}`;
  } else if (canPlay && missing !== null) {
    note = missing > 0 ? `${missing} davon Pflicht` : 'Pflichtspiele geschafft';
    must = played.length + missing;
  }
  return { title, note, must, played: played.length, total };
}

/**
 * Titel und ein Balken pro Spiel, der sich orange füllt. Die Liga steht klein über dem Titel, im Stil der Kong-Box.
 * Die Pflicht ist eine Anzahl, keine bestimmten Partien: Ihre Balken haben einen orangen Rand und „Pflicht“ darunter.
 */
function GamesHeader({ season, me, canPlay, missing, showLeague }) {
  const { title, note, must, played, total } = gamesTitle({ season, meId: me.id, canPlay, missing });
  const league = showLeague && season.leagues.find((l) => l.playerIds.includes(me.id));
  return (
    <div className="px-0.5 pt-1.5">
      {league && (
        <p className="mb-1.5 text-xs font-black tracking-wide text-[#DE754B] uppercase">
          {`${league.name} · ${league.playerIds.length}er-Gruppe`}
        </p>
      )}
      <h2 className="text-[26px] leading-8 font-black text-[#F4ECC2]">{title}</h2>
      {note && <p className={must > 0 ? 'sr-only' : 'mt-1 text-[15px] text-[#8E95A2]'}>{note}</p>}
      <div
        aria-hidden="true"
        className="mt-4 grid gap-x-1.5 gap-y-2"
        style={{ gridTemplateColumns: `repeat(${total}, minmax(0, 1fr))` }}
      >
        {Array.from({ length: total }, (_, i) => {
          const empty = i < must ? 'border-2 border-[#DE754B]' : 'bg-[#2B2F37]';
          return <span key={i} className={`h-3 rounded-full ${i < played ? 'bg-[#DE754B]' : empty}`} />;
        })}
        {must > 0 && (
          <span
            className={`flex items-center justify-center gap-1 text-[13px] leading-4 font-bold ${must > played ? 'text-[#DE754B]' : 'text-[#C9CDD3]'}`}
            style={{ gridColumn: `1 / ${must + 1}` }}
          >
            Pflicht
            {must <= played && <Check className="h-3.5 w-3.5 text-[#DE754B]" strokeWidth={3.5} />}
          </span>
        )}
      </div>
    </div>
  );
}

/**
 * „Meine Spiele“: die eigenen Partien ohne Resultat. Pro Zeile nur das Gegenüber, denn man selbst
 * spielt ja immer mit; ein Tipp auf Bild oder Name öffnet die Player Card.
 * Monat und Frist stehen nicht hier: der Monat ist im Kopf der App und die Frist ab dem 20. in der Box darüber.
 * children: darunter die gespielten in einer Box, ältere eingeklappt (OwnResults).
 * Auf schmalen Handys ist alles etwas enger, damit kurze Namen nicht mitten im Wort umbrechen.
 * showRequired: Pflichtspiele in den Balken zeigen.
 * showLeague: die eigene Liga über dem Titel, false solange Kong sie zeigt.
 * canArrange: false, sobald keine Resultate mehr möglich sind, dann ohne WhatsApp.
 */
export function OpenGames({
  season,
  me,
  playersById,
  describeMatch,
  canArrange,
  showRequired,
  showLeague,
  onRecord,
  onSelectMember,
  children,
}) {
  const open = season.matches.filter(
    (m) => (m.player1Id === me.id || m.player2Id === me.id) && (m.score1 === null || m.score2 === null),
  );
  const month = monthName(season.month);
  return (
    <section className="space-y-4">
      <GamesHeader
        season={season}
        me={me}
        canPlay={canArrange}
        missing={showRequired ? (requiredStatus(season, me.id)?.missing ?? null) : null}
        showLeague={showLeague}
      />
      {open.map((m) => {
        const opponent = playersById[m.player1Id === me.id ? m.player2Id : m.player1Id];
        const st = describeMatch(m);
        return (
          <div
            key={m.id}
            className="flex min-h-24 items-center gap-2.5 rounded-3xl border border-[#24272D] bg-[#181A1E] px-4 py-4 max-[379px]:gap-1.5 max-[379px]:px-3"
          >
            <button
              type="button"
              disabled={!opponent}
              onClick={() => onSelectMember(opponent.id)}
              className="flex min-w-0 flex-1 items-center gap-3 text-left max-[379px]:gap-2"
            >
              <PlayerAvatar
                player={opponent}
                sizeClass="h-14 w-14 text-lg max-[379px]:h-11 max-[379px]:w-11 max-[359px]:h-10 max-[359px]:w-10"
              />
              <span className="min-w-0">
                <span
                  className={`line-clamp-2 text-[17px] leading-6 font-semibold break-words text-[#F3F4F6] max-[359px]:text-base ${opponent ? nameLink : ''}`}
                >
                  {opponent?.nickname || 'Ehemaliges Mitglied'}
                </span>
                <span className="mt-0.5 block text-sm text-[#8E95A2]">{shortLevel(opponent?.sttClass)}</span>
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
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl max-[379px]:w-11 bg-[#252830] text-[#DE754B] transition hover:bg-[#2F333C]"
              >
                <WhatsAppIcon className="h-6 w-6" />
              </a>
            )}
            {st.canRecord ? (
              <button
                type="button"
                onClick={() => onRecord(m)}
                className="h-12 shrink-0 rounded-xl bg-[#252830] px-3 text-sm max-[379px]:px-2 font-black text-[#F4ECC2] transition hover:bg-[#2F333C]"
              >
                {st.recordLabel}
              </button>
            ) : (
              <span className="shrink-0 text-sm text-[#8E95A2]">{st.label}</span>
            )}
          </div>
        );
      })}
      {children}
    </section>
  );
}
