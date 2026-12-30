/** Klassierung zum Anzeigen: Selbsteinschätzungen kurz, „≈ B-Niveau“ wird zu „≈ B“. Gespeichert bleibt der volle Wert. */
export const shortLevel = (sttClass) => sttClass?.replace('-Niveau', '');
