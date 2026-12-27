import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { MonthPreview } from './MonthPreview.jsx';
import { nextMonthPreview } from '../backend/nextMonthPreview';

const person = (id, sttClass, status = 'active') => ({ id, nickname: id, sttClass, status });
const render = (me, others, newIds, inviteHref) =>
  renderToStaticMarkup(
    createElement(MonthPreview, {
      me,
      preview: nextMonthPreview([me, ...others], me, undefined, newIds),
      nextMonth: 'Februar',
      registered: me.status === 'active',
      inviteHref,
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
  it('mit Einladung: Knopf oben und freier Platz am Ende des eigenen Niveaus', () => {
    const level = (n) => Array.from({ length: n }, (_, i) => person(`p${i}`, 'C7'));
    const invited = (me, others) => render(me, others, undefined, 'https://wa.me/?text=Hoi');
    const links = (html) => html.split('href="https://wa.me/?text=Hoi"').length - 1;
    const html = invited(person('Mika', 'C8'), [...level(14), person('Noa', 'D2')]);
    expect(links(html)).toBe(2);
    expect(html).toContain('8 weitere zeigen');
    expect(html.lastIndexOf('wa.me')).toBeGreaterThan(html.indexOf('>p5<'));
    expect(invited(person('Mika', 'C8'), level(7))).not.toContain('weitere zeigen');
    // Pausiert und niemand auf dem eigenen Niveau: der freie Platz steht allein da
    expect(links(invited(person('Mika', 'C8', 'paused'), [person('Noa', 'D2')]))).toBe(2);
    expect(render(person('Mika', 'C8'), level(3))).not.toContain('wa.me');
  });
  it('angemeldet und allein: keine Frage', () => {
    expect(render(person('Mika', 'C8'), [])).toContain('Bisher bist nur du dabei.');
    expect(render(person('Mika', 'C8'), [person('Noa', 'D2')])).toContain('Hier bist bisher nur du.');
  });
  it('Neue stehen nur in ihrer eigenen Box, auch wenn ihr Niveau zugeklappt ist', () => {
    const others = [person('Kim', 'C6'), person('Noa', 'D2'), person('Rita', 'B14', 'paused')];
    const html = render(person('Mika', 'C8'), others, new Set(['Kim', 'Noa', 'Rita']));
    const [before, box] = html.split('Neu im Februar dabei');
    expect(before).not.toMatch(/neu/i);
    expect(box).toContain('>Kim<');
    expect(box).toContain('>Noa<');
    expect(box).not.toContain('>Rita<');
    expect(render(person('Mika', 'C8'), others)).not.toMatch(/neu/i);
  });
  it('ab vier Neuen lässt sich die Reihe wischen', () => {
    const others = ['Kim', 'Noa', 'Ivo', 'Sam'].map((n) => person(n, 'D2'));
    const withNew = (n) => render(person('Mika', 'C8'), others, new Set(others.slice(0, n).map((p) => p.id)));
    expect(withNew(3)).not.toContain('overflow-x-auto');
    expect(withNew(4)).toContain('overflow-x-auto');
  });
  it('Pausierte stehen in der letzten Box, nach den Neuen', () => {
    const html = render(person('Mika', 'C8'), [person('Kim', 'C6'), person('Rita', 'B14', 'paused')], new Set(['Kim']));
    expect(html.split('</section>').at(-2)).toContain('Pausiert');
  });
  it('nicht angemeldet und niemand auf dem Niveau', () =>
    expect(render(person('Mika', 'C8', 'paused'), [person('Noa', 'D2')])).toContain('Noch niemand dabei.'));
});
