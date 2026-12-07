// Status eines Mitglieds, wie ihn die App zeigt:
//   dabei     aktiv und in einer Liga des laufenden Monats
//   offen     aktiv, aber noch keiner Liga zugeteilt (neu oder zurück aus einer Pause);
//             wird beim nächsten Monatswechsel nach Level eingeteilt
//   pausiert  hat sich selbst abgemeldet
//   gesperrt  automatisch, weil die Pflichtspiele nicht erreicht wurden (oder durch einen Admin)

export const MEMBER_STATUS = {
  dabei: { label: 'Dabei', className: 'bg-emerald-500/15 text-emerald-300' },
  offen: { label: 'Offen', className: 'bg-sky-500/15 text-sky-300' },
  pausiert: { label: 'Pausiert', className: 'bg-[#202329] text-[#9CA3AF]' },
  gesperrt: { label: 'Gesperrt', className: 'bg-rose-500/15 text-rose-300' },
};

export function memberStatus(player, activeMemberIds) {
  if (player.status === 'blocked') return 'gesperrt';
  if (player.status === 'paused') return 'pausiert';
  return activeMemberIds.has(player.id) ? 'dabei' : 'offen';
}
