import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { RecordLeagueMatchModal } from './RecordLeagueMatchModal';

const render = (match, props = {}) =>
  renderToStaticMarkup(
    createElement(RecordLeagueMatchModal, {
      match: { id: 'm1', ...match },
      player1: { id: 'a', nickname: 'Malin' },
      player2: { id: 'b', nickname: 'Luca' },
      ...props,
    }),
  );
const open = { score1: null, score2: null };

describe('Resultat eintragen', () => {
  it('wählt bei einem neuen Resultat nichts vor und lässt sich so nicht speichern', () => {
    const html = render(open, { requireChoice: true });
    expect(html).not.toContain('aria-pressed="true"');
    expect(html).toContain('disabled=""');
    expect(html).toContain('Zuerst antippen, wer gewonnen hat');
  });

  it('zeigt beim Korrigieren das eingetragene Resultat', () => {
    const html = render({ score1: 2, score2: 3 }, { requireChoice: true });
    expect(html).toMatch(/aria-pressed="false".*Malin.*aria-pressed="true".*Luca/);
    expect(html).not.toContain('🏆');
    expect(html).not.toContain('disabled=""');
    expect(html).toContain('Resultat speichern');
  });

  it('lässt die alte Version unverändert', () => {
    expect(render(open)).toMatch(/Malin<\/span><span>🏆/);
  });
});
