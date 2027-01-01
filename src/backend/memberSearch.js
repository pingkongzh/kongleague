// Suche nach Leuten: für Admins nach Nickname oder Telefonnummer, im Tab „Ligen“ nur nach Nickname.

// Ohne Unterschied von Gross-/Kleinschreibung und Akzenten («jerome» findet «Jérôme»)
const plain = (text) =>
  (text || '')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();

/** Nummer in beiden üblichen Schreibweisen: 0041791234567 und 0791234567. */
const phoneForms = (phone) => {
  const digits = (phone || '').replace(/\D/g, '');
  return [`00${digits}`, digits.replace(/^41/, '0')];
};

/** Trifft der Name zu? Ohne Eingabe niemand. */
export function matchesName(player, query) {
  const text = plain(query);
  return text !== '' && plain(player?.nickname).includes(text);
}

/** Die Partien, in denen jemand mit diesem Namen spielt. */
export const matchesOf = (matches, playersById, query) =>
  matches.filter((m) => [m.player1Id, m.player2Id].some((id) => matchesName(playersById[id], query)));

export function matchesMember(player, query) {
  const text = plain(query);
  if (!text) return true;
  if (plain(player.nickname).includes(text)) return true;
  // Erst ab 3 Ziffern in den Nummern suchen, sonst trifft fast jede zu
  if (!/^[\d\s+()/.-]+$/.test(text)) return false;
  const digits = text.replace(/\D/g, '');
  return digits.length >= 3 && phoneForms(player.phone).some((form) => form.includes(digits));
}
