// Deterministisches "Los": Für denselben Startwert kommt immer dieselbe
// Reihenfolge heraus. So springt die Tabelle nicht bei jedem Neuladen, und der
// Monatswechsel liefert bei einem zweiten Lauf dasselbe Ergebnis.

function hashString(text) {
  // FNV-1a, 32 Bit
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/** Losnummer eines Spielers für einen bestimmten Startwert (z. B. Liga- oder Saison-ID). */
export function lotValue(seed, playerId) {
  return hashString(`${seed}:${playerId}`);
}
