import { describe, expect, it } from 'vitest';
import { tabFromUrl } from './useNotifications';

describe('Angetippte Benachrichtigung', () => {
  it('öffnet nur bekannte Tabs, den Admin-Tab nur für Admins', () => {
    expect(tabFromUrl('?tab=matches', false)).toBe('matches');
    expect(tabFromUrl('?tab=admin', true)).toBe('admin');
    expect(tabFromUrl('?tab=admin', false)).toBeNull();
    expect(tabFromUrl('?tab=sonstwas', true)).toBeNull();
    expect(tabFromUrl('', true)).toBeNull();
  });
});
