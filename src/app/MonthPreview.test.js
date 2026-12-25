import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { MonthPreview } from './MonthPreview.jsx';
import { nextMonthPreview } from '../backend/nextMonthPreview';

const person = (id, sttClass, status = 'active') => ({ id, nickname: id, sttClass, status });
const render = (me, others, newIds) =>
  renderToStaticMarkup(
    createElement(MonthPreview, {
      me,
      preview: nextMonthPreview([me, ...others], me, undefined, newIds),
      nextMonth: 'Februar',
      registered: me.status === 'active',
    }),
  );

// Offene und zugeklappte Zeilen samt Anzahl, z. B. ['Auf deinem Niveau (C) 2 offen', 'Pausiert 1']
const rows = (html) =>
  [...html.matchAll(/<button[^>]*aria-expanded="(true|false)".*?<\/button>/g)].map(([row, open]) => {
    const [title, count] = [...row.matchAll(/<span class="[^"]*font-(?:extrabold|bold)[^"]*text-[^"]*">([^<]+)</g)]
      .map((m) => m[1])
      .filter((text, i, all) => i === 0 || i === all.length - 1);
    return `${title} ${count}${open === 'true' ? ' offen' : ''}`;
  });

describe('Monatsvorschau nach Niveau', () => {
  it('eigenes Niveau zuerst und offen, die anderen und die Pausierten als Zeilen', () => {
    const html = render(person('Mika', 'C8'), [
      person('Kim', 'C6'),
      person('Noa', 'D2'),
      person('Rita', 'B14', 'paused'),
    ]);
    expect(rows(html)).toEqual(['Auf deinem Niveau (C) 2 offen', 'Niveau D 1', 'Pausiert 1']);
    expect(html).toContain('>Du<');
    expect(html).toContain('>Kim<');
    expect(html).not.toContain('>Noa<');
    expect(html).not.toContain('>Rita<');
  });
  it('wer pausiert, zählt auf dem eigenen Niveau nicht mit', () => {
    const html = render(person('Mika', 'C8', 'paused'), [person('Kim', 'C6')]);
    expect(rows(html)).toEqual(['Auf deinem Niveau (C) 1 offen', 'Pausiert 1']);
    expect(html).not.toContain('>Du<');
  });
  it('zeigt zuerst zwei Reihen, für nur eine weitere Person keinen Knopf', () => {
    const level = (n) => Array.from({ length: n }, (_, i) => person(`p${i}`, 'C7'));
    expect(render(person('Mika', 'C8'), level(8))).not.toContain('weitere zeigen');
    expect(render(person('Mika', 'C8'), level(14))).toContain('7 weitere zeigen');
  });
  it('angemeldet und allein: keine Frage', () => {
    expect(render(person('Mika', 'C8'), [])).toContain('Bisher bist nur du dabei.');
    expect(render(person('Mika', 'C8'), [person('Noa', 'D2')])).toContain('Bisher bist nur du dabei.');
  });
  it('Neue stehen nur zuunterst, auch wenn ihr Niveau zugeklappt ist', () => {
    const others = [person('Kim', 'C6'), person('Noa', 'D2'), person('Rita', 'B14', 'paused')];
    const html = render(person('Mika', 'C8'), others, new Set(['Kim', 'Noa', 'Rita']));
    const [before, box] = html.split('Neu mit dabei');
    expect(before).not.toMatch(/neu/i);
    expect(box).toContain('>Kim<');
    expect(box).toContain('>Noa<');
    expect(box).not.toContain('>Rita<');
    expect(render(person('Mika', 'C8'), others)).not.toMatch(/neu/i);
  });
  it('nicht angemeldet und niemand auf dem Niveau', () =>
    expect(render(person('Mika', 'C8', 'paused'), [person('Noa', 'D2')])).toContain('Noch niemand dabei.'));
});
