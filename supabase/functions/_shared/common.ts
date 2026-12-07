// Gemeinsame Bausteine der Serverfunktionen (Deno, läuft bei Supabase).
import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2.49.4';

export const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

export function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

export function error(message: string, status = 400, extra: Record<string, unknown> = {}): Response {
  return json({ error: message, ...extra }, status);
}

/** Ruft `handler` auf und beantwortet CORS-Vorabfragen und unerwartete Fehler einheitlich. */
export function serve(handler: (req: Request) => Promise<Response>) {
  Deno.serve(async (req) => {
    if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
    if (req.method !== 'POST') return error('Nur POST ist erlaubt', 405);
    try {
      return await handler(req);
    } catch (e) {
      console.error(e);
      return error('Unerwarteter Fehler, bitte später nochmal versuchen', 500);
    }
  });
}

export function env(name: string): string {
  const value = Deno.env.get(name);
  if (!value) throw new Error(`Umgebungsvariable ${name} fehlt`);
  return value;
}

/** Client mit vollen Rechten, nur hier auf dem Server. */
export function adminClient(): SupabaseClient {
  return createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/** Client mit den Rechten eines Gastes, für das Anmelden. */
export function publicClient(): SupabaseClient {
  return createClient(env('SUPABASE_URL'), env('SUPABASE_ANON_KEY'), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/**
 * Telefonnummer ins einheitliche Format +41791234567 bringen.
 * Gleich wie toE164() in src/lib/phone.js. Liefert null, wenn ungültig.
 */
export function toE164(raw: unknown): string | null {
  let s = String(raw ?? '').trim().replace(/[\s\-./()]/g, '');
  if (!s) return null;
  if (s.startsWith('00')) s = '+' + s.slice(2);
  // Ohne Ländervorwahl nur Schweizer Handynummern (075–079), sonst ist die Nummer
  // mehrdeutig (z. B. französische 06…) und wird abgelehnt.
  else if (/^07[5-9]\d{7}$/.test(s)) s = '+41' + s.slice(1);
  if (!s.startsWith('+')) return null;
  s = s.replace(/^\+410/, '+41'); // +41 079… → +41 79…
  return /^\+[1-9]\d{7,14}$/.test(s) ? s : null;
}

export const isValidPin = (pin: unknown): pin is string => typeof pin === 'string' && /^\d{6}$/.test(pin);

/**
 * Interne Anmelde-E-Mail eines Kontos. Sie hängt von einem geheimen Wert ab,
 * damit niemand die Anmeldung an der Login-Sperre vorbei direkt angreifen kann.
 */
export async function authEmail(userId: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(env('AUTH_PEPPER')),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const signature = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(userId));
  const hex = [...new Uint8Array(signature)].map((b) => b.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 32)}@users.kongleague.invalid`;
}

/** Vergleich in konstanter Zeit, damit die Antwortzeit nichts über den Club-Code verrät. */
export function safeEqual(a: string, b: string): boolean {
  const x = new TextEncoder().encode(a);
  const y = new TextEncoder().encode(b);
  let diff = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i += 1) diff |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return diff === 0;
}

export async function readJson(req: Request): Promise<Record<string, unknown>> {
  try {
    const body = await req.json();
    return body && typeof body === 'object' ? body : {};
  } catch {
    return {};
  }
}

export const STT_CLASSES = [
  'Hobby', '≈ D-Niveau', '≈ C-Niveau', '≈ B-Niveau',
  'D1', 'D2', 'D3', 'D4', 'D5',
  'C6', 'C7', 'C8', 'C9', 'C10',
  'B11', 'B12', 'B13', 'B14', 'B15',
  'A16+',
];

/** Sitzung für die App: nur, was supabase.auth.setSession() braucht. */
export function sessionPayload(session: { access_token: string; refresh_token: string }) {
  return { access_token: session.access_token, refresh_token: session.refresh_token };
}
