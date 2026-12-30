import { expect, it, vi } from 'vitest';

const signOut = vi.hoisted(() => vi.fn(async () => ({ error: null })));
vi.mock('./client', () => ({ supabase: { auth: { signOut } }, callFunction: vi.fn() }));
vi.mock('./push', () => ({ forgetPushDevice: vi.fn(async () => {}) }));

import { logout } from './auth';

it('meldet nur dieses Gerät ab, nicht alle Geräte der Person', async () => {
  await logout();
  expect(signOut).toHaveBeenCalledWith({ scope: 'local' });
});
