// Angaben für die Startseite vor dem Login: nächster Abflug, Leute und Ligen.
import { useEffect, useState } from 'react';
import { leagueMonthOf, zurichTime } from '../rules/deadlines';
import { leagueSizes } from '../rules/placement';
import { supabase } from './client';
import { FIRST_MONTH, previewMonth } from './groupPreview';

/** Unter so vielen Leuten gibt es keine Liga. */
const MIN_PEOPLE = 3;

const monthName = (month) => {
  const [year, m] = month.split('-').map(Number);
  return new Intl.DateTimeFormat('de-CH', { month: 'long', timeZone: 'Europe/Zurich' }).format(zurichTime(year, m, 1));
};

/**
 * Monat, in dem man frühestens einsteigen kann: Wer sich bis zum Monatswechsel registriert, spielt im nächsten Monat.
 * numbers: Antwort von league_numbers() oder null. Ohne sie gilt der Folgemonat, frühestens die erste Runde.
 */
export function departureMonth(numbers, now = new Date()) {
  if (numbers) return monthName(previewMonth(numbers.month ? { month: numbers.month } : null, now));
  const { year, month } = leagueMonthOf(now);
  const started = year * 12 + month >= FIRST_MONTH.year * 12 + FIRST_MONTH.month;
  const running = { month: `${year}-${month}` };
  return monthName(previewMonth(started ? running : null, now));
}

/** „45 Leute · 11 Ligen“ oder null, wenn es (noch) keine Liga gibt. Vor dem ersten Monat gilt die Einteilung des Starts. */
export function crowdText(numbers) {
  if (!numbers) return null;
  const { people } = numbers;
  const leagues = numbers.leagues ?? leagueSizes(people).length;
  if (people < MIN_PEOPLE || leagues < 1) return null;
  return `${people} Leute · ${leagues} ${leagues === 1 ? 'Liga' : 'Ligen'}`;
}

/** Lädt die Zahlen ohne Login. loading: noch keine Antwort; numbers bleibt null, wenn sie nicht zu haben sind. */
export function useStartNumbers() {
  const [state, setState] = useState({ loading: true, numbers: null });

  useEffect(() => {
    let stopped = false;
    supabase
      .rpc('league_numbers')
      .then(({ data, error }) => !stopped && setState({ loading: false, numbers: error ? null : data }));
    return () => {
      stopped = true;
    };
  }, []);

  return state;
}
