import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { OpenGames, gamesTitle } from './OpenGames.jsx';

const match = (id, player1Id, player2Id, score1 = null, score2 = null) => ({
  id,
  player1Id,
  player2Id,
  score1,
  score2,
});
const season = {
  month: '2027-01-01',
  deadlines: { resultLock: new Date('2027-01-31T22:00:00+01:00') },
  leagues: [{ id: 'l1', name: 'Liga 4', playerIds: ['a', 'b', 'c', 'd'] }],
  matches: [match('1', 'a', 'b'), match('2', 'c', 'a'), match('3', 'd', 'a', 3, 1), match('4', 'b', 'c')],
};
const person = (id, nickname) => ({ id, nickname, sttClass: 'D2', phone: '+41790000000' });
const playersById = { a: person('a', 'Mika'), b: person('b', 'Noa'), c: person('c', 'Robin'), d: person('d', 'Jona') };
const render = (props) =>
  renderToStaticMarkup(
    createElement(OpenGames, {
      season,
      me: playersById.a,
      playersById,
      describeMatch: () => ({ label: 'Offen', canRecord: true, recordLabel: 'Resultat' }),
      canArrange: true,
      ...props,
    }),
  );

describe('Eigene offene Spiele', () => {
  it('nur das Gegenüber der eigenen offenen Partien', () => {
    const html = render();
    expect(html).toContain('>Noa<');
    expect(html).toContain('>Robin<');
    expect(html).not.toContain('>Mika<');
    expect(html).not.toContain('>Jona<');
    expect(html.match(/>Resultat</g)).toHaveLength(2);
  });
  it('Liga und Gruppengrösse über dem Titel, ausser Kong zeigt sie schon', () => {
    expect(render({ showLeague: true })).toContain('>Liga 4 · 4er-Gruppe<');
    expect(render({ showLeague: false })).not.toContain('Liga 4');
  });
  it('Titel ohne Monat und Frist', () => {
    expect(render()).toContain('>Noch 2 Spiele<');
    expect(render()).not.toContain('22:00');
  });
  it('nach der Resultatsperre ohne WhatsApp, mit dem Stand statt dem Knopf', () => {
    const html = render({ canArrange: false, describeMatch: () => ({ label: 'Nicht gespielt', canRecord: false }) });
    expect(html).not.toContain('WhatsApp');
    expect(html).toContain('Nicht gespielt');
  });
  it('ehemaliges Mitglied', () =>
    expect(render({ playersById: { a: playersById.a } })).toContain('Ehemaliges Mitglied'));
});

describe('Titel über den eigenen Spielen', () => {
  const title = (matches, canPlay = true) => gamesTitle({ season: { matches }, meId: 'a', canPlay });
  const open = [match('1', 'a', 'b'), match('2', 'c', 'a')];
  it('zählt nur die eigenen Spiele', () =>
    expect(title([...open, match('3', 'd', 'a', 3, 1), match('4', 'b', 'c')])).toEqual({
      title: 'Noch 2 Spiele',
      note: '',
      must: 0,
      played: 1,
      total: 3,
    }));
  it('noch keins gespielt: „Deine …“, nach dem ersten „Noch …“', () => {
    expect(title([...open, match('3', 'd', 'a')]).title).toBe('Deine 3 Spiele');
    expect(title([match('1', 'a', 'b')]).title).toBe('Dein Spiel');
    expect(title([match('1', 'a', 'b'), match('2', 'c', 'a', 3, 1)]).title).toBe('Noch 1 Spiel');
    expect(title(open, false).title).toBe('0 von 2 gespielt');
  });
  it('alles gespielt: Bilanz aus eigener Sicht', () =>
    expect(title([match('1', 'a', 'b', 3, 1), match('2', 'c', 'a', 0, 3), match('3', 'd', 'a', 3, 2)])).toMatchObject({
      title: 'Alles gespielt!',
      note: '2 Siege, 1 Niederlage',
    }));
  it('Pflichtspiele: wie viele noch fehlen, dann geschafft', () => {
    const note = (played, canPlay = true) => {
      const matches = ['b', 'c', 'd'].map((p, i) => (i < played ? match(p, 'a', p, 3, 0) : match(p, 'a', p)));
      return gamesTitle({
        season: { matches },
        meId: 'a',
        canPlay,
        missing: Math.max(0, 2 - played),
      }).note;
    };
    expect(note(0)).toBe('2 davon Pflicht');
    expect(note(1)).toBe('1 davon Pflicht');
    expect(note(2)).toBe('Pflichtspiele geschafft');
    expect(note(3)).toBe('3 Siege, 0 Niederlagen');
    expect(note(1, false)).toBe('');
  });
  it('Pflicht-Balken: gespielte und noch fehlende, nicht ohne Angabe und nicht am Ende', () => {
    const must = (played, missing, canPlay = true) => {
      const matches = ['b', 'c', 'd'].map((p, i) => (i < played ? match(p, 'a', p, 3, 0) : match(p, 'a', p)));
      return gamesTitle({ season: { matches }, meId: 'a', canPlay, missing }).must;
    };
    expect([must(0, 2), must(1, 1), must(2, 0)]).toEqual([2, 2, 2]);
    expect(must(1, 2)).toBe(3); // eines davon ein eigenes Forfait, das nicht zählt
    expect([must(1, null), must(3, 0), must(1, 3), must(1, 1, false)]).toEqual([0, 0, 0, 0]);
  });
  it('nach eigenen Forfaits: Pflichtspiele nicht mehr möglich, die Bilanz zählt Forfaits separat', () => {
    const forfeit = (p) => ({ ...match(p, 'a', p, 0, 3), forfeitBy: 'a' });
    const of = (matches, missing) =>
      gamesTitle({ season: { month: '2027-02-01', matches }, meId: 'a', canPlay: true, missing });
    const text = 'Pflichtspiele nicht mehr möglich';
    expect(of([forfeit('b'), forfeit('c'), match('d', 'a', 'd')], 2)).toMatchObject({
      title: 'Noch 1 Spiel',
      note: text,
    });
    expect(of([forfeit('b'), forfeit('c'), match('d', 'a', 'd', 3, 0)], 1)).toMatchObject({
      title: 'Alles eingetragen',
      note: text,
    });
    expect(of([forfeit('b'), match('c', 'a', 'c', 3, 1), match('d', 'a', 'd', 3, 0)], 0)).toMatchObject({
      title: 'Alles gespielt!',
      note: '2 Siege, 0 Niederlagen, 1 Forfait',
    });
  });
  it('nach der Resultatsperre: kein „Noch …“ mehr', () =>
    expect(title([...open, match('3', 'd', 'a', 3, 1)], false).title).toBe('1 von 3 gespielt'));
});
