import { nameList } from '../backend/requiredGames';
import { requiredStatus } from '../backend/requiredStatus';
import { ConfirmDialog } from './ConfirmDialog';
import { monthName } from './MonthTab';

/** Was das Forfait für die eigenen Pflichtspiele heisst; leer, wenn sie schon geschafft sind. */
export function forfeitNote({ match, me, season, playersById }) {
  const { missing, open } = requiredStatus(season, me.id);
  const others = open.filter((m) => m.id !== match.id);
  if (missing > others.length) {
    return `Damit erreichst du deine Pflichtspiele nicht und bist im ${monthName(season.month, 1)} gesperrt.`;
  }
  if (missing === 0 || missing < others.length) return '';
  const names = others.map((m) => playersById[m.player1Id === me.id ? m.player2Id : m.player1Id]?.nickname);
  const games = names.length === 1 ? 'dem Spiel' : 'den Spielen';
  return `Mit ${games} gegen ${nameList(names)} erreichst du deine Pflichtspiele trotzdem.`;
}

/** Rückfrage, bevor man selbst Forfait gibt. */
export function ForfeitConfirm({ match, me, season, playersById, busy, onCancel, onConfirm }) {
  const opponent = playersById[match.player1Id === me.id ? match.player2Id : match.player1Id]?.nickname;
  const note = forfeitNote({ match, me, season, playersById });
  return (
    <ConfirmDialog
      title={`Forfait gegen ${opponent}?`}
      stayLabel="Doch spielen"
      confirmLabel="Forfait geben"
      busy={busy}
      onCancel={onCancel}
      onConfirm={onConfirm}
    >
      <p>{opponent} bekommt den Sieg. Für dich zählt es nicht als Pflichtspiel.</p>
      {note && <p className="font-bold text-[#F3F4F6]">{note}</p>}
    </ConfirmDialog>
  );
}
