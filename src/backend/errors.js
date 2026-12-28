// Fehler der Verbindung erkennen und auf Deutsch sagen. Die Browser melden sie englisch und jeder anders.

const CONNECTION =
  /failed to fetch|load failed|fetch failed|networkerror|network request failed|network connection was lost|internet connection appears/i;

export const NO_CONNECTION = 'Keine Verbindung. Bitte versuch es gleich nochmal.';

export function isConnectionError(error) {
  return CONNECTION.test(error?.message || '');
}

/** Text zu einem Fehler: ohne Verbindung ein verständlicher Hinweis, sonst die Meldung selbst. */
export function errorText(error) {
  return isConnectionError(error) ? NO_CONNECTION : error?.message || 'Unbekannter Fehler';
}
