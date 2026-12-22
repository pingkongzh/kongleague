import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { OwnResults, RecentResults, recentResults, timeAgo } from './RecentResults.jsx';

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
const render = (matches) =>
  renderToStaticMarkup(
    createElement(RecentResults, { season: season(matches), playersById: { a: { id: 'a', nickname: 'Mika' } } }),
  );

describe('Spiele aus allen Ligen', () => {
  it('Titel mit dem Monat', () => expect(render([])).toContain('Januar-Spiele aus allen Ligen'));
  it('nur Partien mit Resultat, die neuste zuerst', () =>
    expect(
      recentResults(season([match('alt', '05'), match('offen', null, null, null), match('neu', '15')])).map(
        (m) => m.id,
      ),
    ).toEqual(['neu', 'alt']));
  it('zuerst fünf, der Rest über „Mehr anzeigen“', () => {
    const many = ['01', '02', '03', '04', '05', '06'].map((d) => match(d, d));
    expect(render(many).match(/3 : 1/g)).toHaveLength(5);
    expect(render(many)).toContain('Mehr anzeigen');
    expect(render(many.slice(1))).not.toContain('Mehr anzeigen');
  });
  it('noch keine Resultate', () => expect(render([])).toContain('Im Januar gibt es noch keine Resultate.'));
  it('unbekanntes Mitglied', () => expect(render([match('x', '05')])).toContain('Ehemaliges Mitglied'));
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
  const own = (matches, state = {}, me = { id: 'a' }) =>
    renderToStaticMarkup(
      createElement(OwnResults, {
        season: season(matches),
        me,
        playersById: {},
        describeMatch: () => ({ label: 'Eingetragen', note: '', canRecord: false, canDispute: false, ...state }),
      }),
    );
  it('nur eigene und nur mit Resultat', () => {
    expect(own([match('x', '05'), match('offen', null, null, null)]).match(/3 : 1/g)).toHaveLength(1);
    expect(own([match('x', '05')], {}, { id: 'z' })).toBe('');
  });
  it('Korrigieren und Anfechten bleiben erreichbar', () => {
    const html = own([match('x', '05')], {
      canRecord: true,
      recordLabel: 'Korrigieren',
      canDispute: true,
      note: 'bis morgen',
    });
    expect(html).toContain('Korrigieren');
    expect(html).toContain('Anfechten');
    expect(html).toContain('bis morgen');
  });
  it('angefochten: Stand ist sichtbar', () =>
    expect(own([{ ...match('x', '05'), status: 'disputed' }], { label: 'Angefochten', tone: 'warn' })).toContain(
      'Angefochten',
    ));
});
