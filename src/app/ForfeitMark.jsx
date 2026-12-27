/** Kleiner Hinweis vor dem Resultat, wenn die Partie nicht gespielt, sondern per Forfait entschieden wurde. */
export function ForfeitMark({ match }) {
  if (!match.forfeitBy) return null;
  return <span className="mr-2 text-[11px] font-medium text-[#8E95A2]">Forfait</span>;
}
