// Status eines Mitglieds, wie ihn die App zeigt:
//   dabei     aktiv; auch wer nach einer Pause wieder angemeldet ist und erst ab dem nächsten Monat spielt
//   neu       aktiv und noch nie in einer Liga; wird beim nächsten Monatswechsel nach Level eingeteilt
//   pausiert  hat sich selbst abgemeldet
//   gesperrt  automatisch, weil die Pflichtspiele nicht erreicht wurden (oder durch einen Admin)
//   ausgeschlossen  dauerhaft durch einen Admin; spielt den laufenden Monat fertig, kann sich
//             nicht mehr anmelden und wird nicht mehr eingeteilt

export const MEMBER_STATUS = {
  dabei: { label: 'Dabei' },
  neu: { label: 'Neu' },
  pausiert: { label: 'Pausiert' },
  gesperrt: { label: 'Gesperrt' },
  ausgeschlossen: { label: 'Ausgeschlossen' },
};

/** newMemberIds: wer noch nie in einer Liga war. Vor dem ersten Monat, also ohne Ligen, sind das alle. */
export function memberStatus(player, activeMemberIds, newMemberIds) {
  if (player.status === 'excluded') return 'ausgeschlossen';
  if (player.status === 'blocked') return 'gesperrt';
  if (player.status === 'paused') return 'pausiert';
  return activeMemberIds.size === 0 || newMemberIds.has(player.id) ? 'neu' : 'dabei';
}
