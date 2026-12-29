/** Resultat einer Partie, „3 : 1“; bei einem Forfait nur das Wort, denn die Sätze wurden nicht gespielt. */
export function MatchScore({ match }) {
  return match.forfeitBy ? 'Forfait' : `${match.score1} : ${match.score2}`;
}
