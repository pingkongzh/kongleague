import { describe, expect, it } from 'vitest';
import { installGuideFor, mayShowHint } from './appInstall';

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)';
const ANDROID = 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko)';
const guide = (userAgent, standalone = false) => installGuideFor({ userAgent, standalone });

describe('installGuideFor', () => {
  it('unterscheidet Safari vor und ab iOS 26', () => {
    expect(guide(`${IPHONE} Version/26.1 Mobile/15E148 Safari/604.1`)).toBe('iphoneSafari');
    expect(guide(`${IPHONE} Version/18.6 Mobile/15E148 Safari/604.1`)).toBe('iphoneSafariOld');
  });
  it('erkennt Chrome und andere Browser am iPhone', () => {
    expect(guide(`${IPHONE} CriOS/143.0.0.0 Mobile/15E148 Safari/604.1`)).toBe('iphoneChrome');
    expect(guide(`${IPHONE} FxiOS/145.0 Mobile/15E148 Safari/605.1.15`)).toBe('iphoneOther');
  });
  it('erkennt Android-Handys', () => {
    expect(guide(`${ANDROID} Chrome/143.0.0.0 Mobile Safari/537.36`)).toBe('android');
  });
  it('zeigt in der installierten App, am Computer und am Tablet nichts', () => {
    expect(guide(`${IPHONE} Version/26.1 Mobile/15E148 Safari/604.1`, true)).toBeNull();
    expect(guide(`${ANDROID} Chrome/143.0.0.0 Mobile Safari/537.36`, true)).toBeNull();
    expect(guide(`${ANDROID} Chrome/143.0.0.0 Safari/537.36`)).toBeNull();
    expect(
      guide('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/26.1 Safari/605.1.15'),
    ).toBeNull();
  });
  it('zeigt in eingebauten Browsern nichts, dort lässt sich nichts installieren', () => {
    expect(guide(`${IPHONE} Mobile/15E148 Instagram 400.0.0`)).toBeNull();
    expect(guide(`${IPHONE} Mobile/15E148`)).toBeNull();
    expect(
      guide('Mozilla/5.0 (Linux; Android 15; Pixel 9; wv) Version/4.0 Chrome/143.0 Mobile Safari/537.36'),
    ).toBeNull();
  });
});

describe('mayShowHint', () => {
  const DAY = 24 * 60 * 60 * 1000;
  const now = Date.UTC(2027, 0, 20);

  it('kommt 7 Tage nach dem Wegtippen wieder', () => {
    expect(mayShowHint({}, now)).toBe(true);
    expect(mayShowHint({ dismissals: 1, dismissedAt: now - 6 * DAY }, now)).toBe(false);
    expect(mayShowHint({ dismissals: 1, dismissedAt: now - 7 * DAY }, now)).toBe(true);
  });
  it('erscheint höchstens dreimal und nie nach dem Installieren', () => {
    expect(mayShowHint({ dismissals: 3, dismissedAt: now - 99 * DAY }, now)).toBe(false);
    expect(mayShowHint({ installed: true }, now)).toBe(false);
  });
});
