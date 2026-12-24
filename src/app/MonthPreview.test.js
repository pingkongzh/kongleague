import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { MonthPreview } from './MonthPreview.jsx';
import { nextMonthPreview } from '../backend/nextMonthPreview';

const person = (id, sttClass, status = 'active') => ({ id, nickname: id, sttClass, status });
const render = (me, others, newIds) =>
  renderToStaticMarkup(
    createElement(MonthPreview, {
      preview: nextMonthPreview([me, ...others], me, undefined, newIds),
      nextMonth: 'Februar',
      registered: me.status === 'active',
    }),
  );

describe('Monatsvorschau nach Niveau', () => {
  it('zuerst nur das eigene Niveau und die Pausierten, der Rest hinter dem Knopf', () => {
    const html = render(person('Mika', 'C8'), [
      person('Kim', 'C6'),
      person('Noa', 'D2'),
      person('Rita', 'B14', 'paused'),
    ]);
    expect(html).toContain('Kim');
    expect(html).toContain('Rita');
    expect(html).not.toContain('Noa');
    expect(html).toContain('Alle 3 anzeigen');
  });
  it('kein Knopf, wenn es keine anderen Niveaus gibt', () =>
    expect(render(person('Mika', 'C8'), [person('Kim', 'C6')])).not.toContain('anzeigen'));
  it('angemeldet und allein: keine Frage', () => {
    expect(render(person('Mika', 'C8'), [])).toContain('Bisher bist nur du dabei.');
    expect(render(person('Mika', 'C8'), [person('Noa', 'D2')])).toContain('Bisher bist nur du dabei.');
  });
  it('Neue sind angeschrieben und oben gezählt, auch wenn ihr Niveau zugeklappt ist', () => {
    const others = [person('Kim', 'C6'), person('Noa', 'D2'), person('Rita', 'B14', 'paused')];
    const html = render(person('Mika', 'C8'), others, new Set(['Kim', 'Noa', 'Rita']));
    expect(html).toContain('2 Leute sind neu dabei');
    expect(html.match(/>Neu</g)).toHaveLength(1);
    expect(html).toContain('Neu in der Liga');
    expect(html).toContain('Noa'); // in der Box für Neue, obwohl D zugeklappt ist
    expect(render(person('Mika', 'C8'), others)).not.toMatch(/neu/i);
  });
  it('nicht angemeldet und niemand auf dem Niveau', () =>
    expect(render(person('Mika', 'C8', 'paused'), [person('Noa', 'D2')])).toContain('Noch niemand dabei.'));
});
