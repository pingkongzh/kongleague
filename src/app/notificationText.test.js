import { describe, expect, it } from 'vitest';
import { notificationText } from './Notifications';

describe('Text zu den Benachrichtigungen', () => {
  it('nennt die Meldungen für Admins nur Admins', () => {
    expect(notificationText('ready', true)).toContain('registriert');
    expect(notificationText('ready', false)).not.toContain('registriert');
    expect(notificationText('ready')).not.toContain('Admin');
  });
});
