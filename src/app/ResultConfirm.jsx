import { MatchPlayer } from '../features/league/MatchPlayer';
import { timeAgo } from './RecentResults';

const deadline = new Intl.DateTimeFormat('de-CH', {
  timeZone: 'Europe/Zurich',
  weekday: 'long',
  hour: '2-digit',
  minute: '2-digit',
});

/** Frage in der Karte: beim ersten Mal, oder wenn das Gegenüber ein anderes Resultat eingetragen hat. */
export function confirmTitle(match, playersById) {
  if (match.previousScore1 === null) return 'Stimmt das Resultat?';
  const name = playersById[match.enteredBy]?.nickname || 'Dein Gegenüber';
  return `${name} sagt ${match.score1}:${match.score2} statt ${match.previousScore1}:${match.previousScore2}`;
}

/** Resultate, auf die man noch antworten soll, zuoberst in „Meine Spiele“. */
export function ResultConfirm({ matches, season, playersById, busyId, onConfirm, onReject, onSelectMember }) {
  return matches.map((m) => (
    <section key={m.id} className="rounded-2xl border border-[#DE754B]/60 bg-[#181A1E] p-3.5">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="min-w-0 text-[13px] font-extrabold text-[#F3F4F6]">{confirmTitle(m, playersById)}</h3>
        <span className="shrink-0 text-[11px] text-[#8E95A2]">{timeAgo(m.enteredAt)}</span>
      </div>
      <div className="mt-3 flex items-center justify-between gap-2">
        <div className="min-w-0 flex-1">
          <MatchPlayer player={playersById[m.player1Id]} season={season} onSelectMember={onSelectMember} />
        </div>
        <span className="flex h-9 shrink-0 items-center rounded-xl bg-[#111215] px-3 text-sm font-black tracking-wider text-[#F4ECC2] ring-1 ring-[#2A2D35]">
          {m.score1} : {m.score2}
        </span>
        <div className="min-w-0 flex-1">
          <MatchPlayer player={playersById[m.player2Id]} season={season} onSelectMember={onSelectMember} alignRight />
        </div>
      </div>
      <div className="mt-3.5 grid grid-cols-2 gap-2">
        <button
          type="button"
          disabled={busyId === m.id}
          onClick={() => onReject(m)}
          className="h-10 rounded-lg bg-[#252830] text-xs font-black text-[#D1D5DB] transition hover:bg-[#30343E] disabled:opacity-60"
        >
          Stimmt nicht
        </button>
        <button
          type="button"
          disabled={busyId === m.id}
          onClick={() => onConfirm(m)}
          className="h-10 rounded-lg bg-[#DE754B] text-xs font-black text-[#060708] transition hover:bg-[#E78760] disabled:opacity-60"
        >
          Stimmt
        </button>
      </div>
      <p className="mt-2.5 text-center text-[11px] text-[#8E95A2]">
        Ohne Antwort gilt es ab {deadline.format(new Date(m.correctionUntil))}
      </p>
    </section>
  ));
}
