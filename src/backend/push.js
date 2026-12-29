// Benachrichtigungen auf diesem Gerät ein- und ausschalten (Web-Push).
// Empfang: public/sw.js · Versand: supabase/functions/push

import { supabase } from './client';
import { backendConfig } from './config';
import { errorText } from './errors';

/**
 * Was geht auf diesem Gerät?
 * 'off' (Server nicht eingerichtet) · 'install' (iPhone im Browser: zuerst als App speichern) ·
 * 'unsupported' · 'blocked' (in den Einstellungen des Geräts verboten) · 'ready'
 */
export function pushSupport({ publicKey, hasPush, isIphoneBrowser, permission }) {
  if (!publicKey) return 'off';
  if (!hasPush) return isIphoneBrowser ? 'install' : 'unsupported';
  return permission === 'denied' ? 'blocked' : 'ready';
}

export const hasPush = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

/** Öffentlicher Schlüssel als Bytes, so will ihn der Browser. */
export function keyBytes(base64url) {
  const base64 = base64url.replace(/-/g, '+').replace(/_/g, '/');
  return Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
}

function within(ms, promise) {
  return Promise.race([
    promise,
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error('Das hat zu lange gedauert, versuch es nochmals')), ms),
    ),
  ]);
}

export async function registerWorker() {
  await navigator.serviceWorker.register('/sw.js');
}

async function currentSubscription() {
  if (!hasPush()) return null;
  const registration = await navigator.serviceWorker.getRegistration('/');
  return (await registration?.pushManager.getSubscription()) ?? null;
}

/** Ist dieses Gerät für die angemeldete Person eingeschaltet? Die Adresse kann noch jemand anderem gehören. */
export async function isPushOn() {
  if (window.Notification?.permission !== 'granted') return false;
  const subscription = await currentSubscription();
  if (!subscription) return false;
  const { data, error } = await supabase
    .from('push_subscriptions')
    .select('id')
    .eq('endpoint', subscription.endpoint)
    .maybeSingle();
  if (error) throw new Error(errorText(error));
  return data !== null;
}

/** Fragt nach der Erlaubnis und meldet das Gerät an. Direkt aus einem Klick aufrufen, sonst fragt das iPhone nicht. */
export async function turnPushOn() {
  const permission = await window.Notification.requestPermission();
  if (permission !== 'granted') return false;
  await registerWorker();
  const registration = await within(10_000, navigator.serviceWorker.ready);
  const subscription =
    (await registration.pushManager.getSubscription()) ||
    (await within(
      20_000,
      registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: keyBytes(backendConfig.vapidPublicKey),
      }),
    ));
  const { endpoint, keys } = subscription.toJSON();
  const { error } = await supabase.rpc('save_push_subscription', {
    p_endpoint: endpoint,
    p_p256dh: keys.p256dh,
    p_auth: keys.auth,
  });
  if (error) throw new Error(errorText(error));
  return true;
}

export async function turnPushOff() {
  const subscription = await currentSubscription();
  if (!subscription) return;
  const { error } = await supabase.from('push_subscriptions').delete().eq('endpoint', subscription.endpoint);
  // Ohne Adresse im Browser kommt nichts mehr an, auch wenn der Eintrag auf dem Server noch steht
  await subscription.unsubscribe();
  if (error) throw new Error(errorText(error));
}

/** Vor dem Abmelden: Auf diesem Gerät soll nichts mehr ankommen. Darf das Abmelden nie aufhalten. */
export async function forgetPushDevice() {
  try {
    await within(3000, turnPushOff());
  } catch {
    // Der Server entfernt Adressen, die es nicht mehr gibt, beim nächsten Versand
  }
}
