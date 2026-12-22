import { describe, expect, it } from 'vitest';
import { assetsInHtml, mayReloadNow, newVersion } from './appUpdate';

const html = (js, css) =>
  `<script type="module" crossorigin src="/assets/${js}"></script><link rel="stylesheet" href="/assets/${css}">`;

describe('newVersion', () => {
  const loaded = ['/assets/LeagueApp-c3.js', '/assets/index-a1.js', '/assets/index-b2.css'];

  it('meldet nichts, wenn alles schon geladen ist (auch mit nachgeladenen Dateien)', () => {
    expect(newVersion(html('index-a1.js', 'index-b2.css'), loaded)).toBeNull();
  });
  it('erkennt neuen Code und neue Stile', () => {
    expect(newVersion(html('index-x9.js', 'index-b2.css'), loaded)).toContain('index-x9.js');
    expect(newVersion(html('index-a1.js', 'index-y8.css'), loaded)).toContain('index-y8.css');
  });
  it('ignoriert Antworten ohne App (Fehlerseite) und den Entwicklungsserver', () => {
    expect(newVersion('<h1>Fehler</h1>', loaded)).toBeNull();
    expect(newVersion(html('index-x9.js', 'index-b2.css'), [])).toBeNull();
  });
  it('liest Dateinamen auch aus vollständigen Adressen', () => {
    expect(assetsInHtml('https://app.pingkong.club/assets/index-a_1-.js')).toEqual(['/assets/index-a_1-.js']);
  });
});

describe('mayReloadNow', () => {
  const free = { version: 'neu', held: false, msSinceReturn: 300, triedVersion: null };

  it('lädt direkt nach dem Zurückkehren neu, wenn nichts offen ist', () => {
    expect(mayReloadNow(free)).toBe(true);
  });
  it('lädt nie neu, solange etwas offen ist', () => {
    expect(mayReloadNow({ ...free, held: true })).toBe(false);
  });
  it('lädt nicht mitten im Benutzen neu und keine Version zweimal', () => {
    expect(mayReloadNow({ ...free, msSinceReturn: Infinity })).toBe(false);
    expect(mayReloadNow({ ...free, triedVersion: 'neu' })).toBe(false);
  });
});
