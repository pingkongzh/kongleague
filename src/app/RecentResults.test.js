import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { OwnResults, ProgressBar, monthProgress, recentResults, timeAgo } from './RecentResults.jsx';

const match = (id, day, score1 = 3, score2 = 1) => ({
  id,
  leagueId: 'l1',
  player1Id: 'a',
  player2Id: 'b',
  score1,
  score2,
  enteredAt: day && `2027-01-${day}T12:00:00Z`,
});
const season = (matches) => ({ month: '2027-01-01', leagues: [{ id: 'l1', name: 'Liga 1' }], matches });
describe('Resultate des Monats', () => {
  it('nur Partien mit Resultat, die neuste zuerst', () =>
    expect(
      recentResults(season([match('alt', '05'), match('offen', null, null, null), match('neu', '15')])).map(
        (m) => m.id,
      ),
    ).toEqual(['neu', 'alt']));
  const bar = (matches) => renderToStaticMarkup(createElement(ProgressBar, { season: season(matches) }));
  it('Fortschritt: zählt nur Partien mit Resultat, 100 % erst wenn alle gespielt sind', () => {
    const list = (played, total) =>
      Array.from({ length: total }, (_, i) => (i < played ? match(`m${i}`, '05') : match(`m${i}`, null, null, null)));
    const percent = (played, total) => monthProgress(season(list(played, total))).percent;
    expect(percent(0, 40)).toBe(0);
    expect(percent(1, 200)).toBe(1);
    expect(percent(27, 64)).toBe(42);
    expect(percent(199, 200)).toBe(99);
    expect(percent(40, 40)).toBe(100);
    expect(percent(0, 0)).toBe(0);
    expect(bar(list(27, 64))).toContain('42 % gespielt');
    expect(bar(list(27, 64))).toContain('27 von 64 Spielen');
  });
});

describe('Zeitangabe', () => {
  const now = new Date('2027-01-15T20:00:00+01:00');
  it.each([
    ['2027-01-15T19:59:40+01:00', 'gerade eben'],
    ['2027-01-15T20:00:30+01:00', 'gerade eben'], // Uhr des Handys geht leicht nach
    ['2027-01-15T19:59:00+01:00', 'vor 1 Minute'],
    ['2027-01-15T19:01:00+01:00', 'vor 59 Minuten'],
    ['2027-01-15T19:00:00+01:00', 'vor 1 Stunde'],
    ['2027-01-14T21:00:00+01:00', 'vor 23 Stunden'],
    ['2027-01-14T20:00:00+01:00', 'gestern'],
    ['2027-01-14T00:10:00+01:00', 'gestern'],
    ['2027-01-13T23:50:00+01:00', 'vor 2 Tagen'],
    ['2027-01-05T12:00:00+01:00', 'vor 10 Tagen'],
  ])('%s → %s', (date, text) => expect(timeAgo(date, now)).toBe(text));
  it('Tag mit Zeitumstellung', () =>
    expect(timeAgo('2027-03-27T12:00:00+01:00', new Date('2027-03-28T14:00:00+02:00'))).toBe('gestern'));
  it('ohne Zeitpunkt leer', () => expect(timeAgo(null, now)).toBe(''));
});

describe('Eigene Partien mit Resultat', () => {
  const own = (matches, state = {}, me = { id: 'a' }, playersById = {}) =>
    renderToStaticMarkup(
      createElement(OwnResults, {
        season: season(matches),
        me,
        playersById,
        describeMatch: () => ({ label: 'Eingetragen', canRecord: false, ...state }),
      }),
    );
  it('nur eigene und nur mit Resultat', () => {
    expect(own([match('x', '05')]).match(/3 : 1/g)).toHaveLength(1);
    expect(own([match('offen', null, null, null)])).toBe('');
    expect(own([match('x', '05')], {}, { id: 'z' })).toBe('');
  });
  it('aus eigener Sicht: nur das Gegenüber, eigene Sätze zuerst', () => {
    const playersById = { a: { id: 'a', nickname: 'Mika' }, b: { id: 'b', nickname: 'Noa' } };
    const asA = own([match('x', '05')], {}, { id: 'a' }, playersById);
    expect(asA).toContain('Noa');
    expect(asA).not.toContain('Mika');
    expect(asA).toContain('Gewonnen');
    expect(asA).toContain('3 : 1');
    const asB = own([match('x', '05')], {}, { id: 'b' }, playersById);
    expect(asB).toContain('Mika');
    expect(asB).toContain('Verloren');
    expect(asB).toContain('1 : 3');
  });
  it('Ändern und Zurücknehmen sind erreichbar', () => {
    const html = own([match('x', '05')], {
      canRecord: true,
      recordLabel: 'Ändern',
      canRevoke: true,
    });
    expect(html).toContain('Ändern');
    expect(html).toContain('Zurücknehmen');
  });
  it('was man noch bestätigen soll, steht nicht hier, sondern zuoberst', () =>
    expect(own([match('x', '05')], { needsAnswer: true })).toBe(''));
  it('Forfait steht statt der Sätze, mit Sieg oder Niederlage', () => {
    const forfeit = { ...match('x', '05', 3, 0), forfeitBy: 'b' };
    expect(own([forfeit])).toContain('Forfait');
    expect(own([forfeit])).toContain('Gewonnen');
    expect(own([forfeit])).not.toContain('3 : 0');
    expect(own([match('x', '05')])).not.toContain('Forfait');
  });
  it('abgeschlossene sind eingeklappt, solange noch ein Spiel offen ist', () => {
    const open = match('offen', null, null, null);
    const html = own([match('x', '05'), open]);
    expect(html).toContain('1 abgeschlossen');
    expect(html).not.toContain('3 : 1');
    expect(own([match('x', '05')])).toContain('3 : 1');
  });
  it('was man noch ändern kann oder ein Admin entscheidet, bleibt sichtbar', () => {
    const open = match('offen', null, null, null);
    expect(own([match('x', '05'), open], { canRecord: true, recordLabel: 'Ändern' })).toContain('3 : 1');
    expect(own([{ ...match('x', '05'), status: 'disputed' }, open])).toContain('3 : 1');
    expect(own([match('x', '05'), open], { canRecord: true, recordLabel: 'Als Admin ändern' })).not.toContain('3 : 1');
  });
  it('noch nicht bestätigt bleibt sichtbar, auch wenn man nach der Resultatsperre nichts mehr ändern kann', () => {
    const open = match('offen', null, null, null);
    const entered = { ...match('x', '05'), status: 'entered', correctionUntil: '2999-01-01T00:00:00Z' };
    expect(own([entered, open])).toContain('3 : 1');
    expect(own([entered, open])).toContain('Wartet auf Bestätigung');
    const confirmed = own([{ ...entered, confirmedAt: '2027-01-05T12:00:00Z' }, open]);
    expect(confirmed).toContain('1 abgeschlossen');
    expect(confirmed).not.toContain('3 : 1');
  });
  it('der Haken steht eingeklappt in der Zeile, aufgeklappt bei jeder abgeschlossenen Partie', () => {
    const checks = (html) => html.split('lucide-check').length - 1;
    const [x, y] = [match('x', '05'), match('y', '06')];
    expect(checks(own([x, y, match('offen', null, null, null)]))).toBe(1);
    expect(checks(own([x, y]))).toBe(2);
    const pending = { ...match('z', '07'), status: 'entered', correctionUntil: '2999-01-01T00:00:00Z' };
    expect(checks(own([x, y, pending]))).toBe(2);
  });
  it('ein frisches Forfait bleibt sichtbar, auch beim Gegenüber', () => {
    const open = match('offen', null, null, null);
    const forfeit = (correctionUntil) => ({ ...match('x', '05', 3, 0), forfeitBy: 'b', correctionUntil });
    expect(own([forfeit('2999-01-01T00:00:00Z'), open])).toContain('Forfait');
    expect(own([forfeit('2999-01-01T00:00:00Z'), open])).not.toContain('Wartet');
    expect(own([forfeit('2020-01-01T00:00:00Z'), open])).not.toContain('Forfait');
  });
  it('nicht einig: Stand ist sichtbar', () =>
    expect(own([{ ...match('x', '05'), status: 'disputed' }], { label: 'Ein Admin entscheidet' })).toContain(
      'Ein Admin entscheidet',
    ));
});
