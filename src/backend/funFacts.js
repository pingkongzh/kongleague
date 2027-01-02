/** Wer eine Partie gewonnen hat; null ohne Resultat, bei einem Forfait oder solange man uneinig ist. */
export function realWinner(m) {
  if (m.score1 === null || m.score2 === null || m.status === 'disputed' || m.forfeitBy) return null;
  return m.score1 > m.score2 ? m.player1Id : m.player2Id;
}

const ROUND = 25; // jedes 25. Spiel des Monats

const playersOf = (m) => [m.player1Id, m.player2Id];

/** Die Partie, mit der diese Partien alle gespielt waren; null, solange etwas offen ist oder ein Forfait dabei ist. */
function completedBy(matches) {
  if (matches.length < 2 || matches.some((m) => !realWinner(m))) return null;
  return matches.reduce((a, b) => (new Date(b.enteredAt) > new Date(a.enteredAt) ? b : a));
}

/** Aus [{ match, ... }] die mit der frühesten Partie; mehrere, wenn sie dieselbe teilen. */
function earliest(done) {
  const first = done.reduce((a, b) => (!a || new Date(b.match.enteredAt) < new Date(a.match.enteredAt) ? b : a), null);
  return done.filter((d) => d.match.id === first.match.id);
}

/**
 * Fun Facts des Monats, nur aus seinen eigenen Partien gerechnet: Map von der Partie zum Text, höchstens einer pro Partie,
 * der seltenste zuerst. Nie zulasten von jemandem; Forfaits und uneinige Resultate zählen nicht.
 * @param season  mit leagues und matches
 * @param month   Name des Monats, „Januar“
 * @param nameOf  Name zu einer Profil-Id
 */
export function funFacts({ leagues, matches }, month, nameOf) {
  const played = matches.filter(realWinner).sort((a, b) => new Date(a.enteredAt) - new Date(b.enteredAt));
  const facts = new Map();
  const add = (match, text) => !facts.has(match.id) && facts.set(match.id, text);

  const leaguesDone = leagues
    .map((l) => ({ match: completedBy(matches.filter((m) => m.leagueId === l.id)) }))
    .filter((d) => d.match);
  earliest(leaguesDone).forEach((d) => add(d.match, 'Als erste Liga fertig'));

  const peopleDone = leagues
    .flatMap((l) => l.playerIds)
    .map((id) => ({ id, match: completedBy(matches.filter((m) => playersOf(m).includes(id))) }))
    .filter((d) => d.match);
  const fastest = earliest(peopleDone);
  if (fastest.length > 0)
    add(fastest[0].match, `${fastest.length > 1 ? 'Beide' : nameOf(fastest[0].id)} als Erstes fertig`);

  played.forEach((m, i) => {
    if (i === 0) add(m, 'Eröffnungsspiel'); // das allererste im Monat, nicht das erste einer Person
    if ((i + 1) % ROUND === 0) add(m, `${i + 1}. Ligaspiel im ${month}`);
  });
  return facts;
}
