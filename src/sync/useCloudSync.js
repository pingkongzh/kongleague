import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

// Übergangslösung bis Phase 3: Der ganze Club-Zustand liegt als eine JSON-Zeile
// in Supabase (`club_state`, Zeile `main`) und wird zwischen allen Geräten geteilt.
//
// Unterstützt wahlweise `window.__SUPABASE_CONFIG__ = { url, anonKey, table, rowId }`
// oder den bestehenden `window.__PINGKONG_SYNC_URL__`-Endpunkt als Fallback.
const DEFAULT_SUPABASE_CONFIG = {
  url: 'https://oasmdkxuxqhxunktcsui.supabase.co',
  anonKey: 'sb_publishable_jXcGDePnhJxfbbhxE_q5hQ_owXv-KAg',
  table: 'club_state',
  rowId: 'main',
};

// Felder, die diese Version selbst verwaltet. Alle anderen Felder im geteilten
// Datensatz (z. B. Connect-Daten älterer App-Versionen) werden beim Speichern
// unverändert mitgeschickt, damit sie nicht verloren gehen.
const OWN_FIELDS = ['players', 'seasons', 'updatedAt'];

function readSupabaseConfig() {
  if (typeof window === 'undefined') return null;
  if (!window.__SUPABASE_CONFIG__) {
    window.__SUPABASE_CONFIG__ = DEFAULT_SUPABASE_CONFIG;
  }
  const cfg = window.__SUPABASE_CONFIG__;
  if (cfg && typeof cfg === 'object' && cfg.url && cfg.anonKey) {
    return {
      url: String(cfg.url).replace(/\/rest\/v1\/?$/i, '').replace(/\/+$/, ''),
      anonKey: String(cfg.anonKey),
      table: cfg.table ? String(cfg.table) : 'club_state',
      rowId: cfg.rowId ? String(cfg.rowId) : 'main',
    };
  }
  return null;
}

function supabaseHeaders(config, extra = {}) {
  return {
    apikey: config.anonKey,
    ...(config.anonKey.startsWith('eyJ') ? { Authorization: `Bearer ${config.anonKey}` } : {}),
    ...extra,
  };
}

function pickForeignFields(payload) {
  if (!payload || typeof payload !== 'object') return {};
  const rest = {};
  Object.keys(payload).forEach((key) => {
    if (!OWN_FIELDS.includes(key)) rest[key] = payload[key];
  });
  return rest;
}

/**
 * Synchronisiert Spieler und Saisons mit Supabase (Realtime + Polling-Fallback)
 * und zwischen mehreren Tabs desselben Browsers.
 */
export function useCloudSync({ players, seasons, setPlayers, setSeasons }) {
  const [cloudSyncStatus, setCloudSyncStatus] = useState('local');
  const broadcastChannelRef = useRef(null);
  const supabaseRealtimeRef = useRef(null);
  const isApplyingRemoteSnapshotRef = useRef(false);
  const foreignFieldsRef = useRef({});
  // Erst speichern, nachdem der geteilte Stand einmal geladen wurde. Sonst würde
  // ein Gerät beim Start seinen alten lokalen Stand über den gemeinsamen schreiben.
  const hasPulledRef = useRef(false);

  const supabaseConfig = useMemo(() => readSupabaseConfig(), []);

  const cloudEndpoint =
    typeof window !== 'undefined' && window.__PINGKONG_SYNC_URL__
      ? String(window.__PINGKONG_SYNC_URL__)
      : '';

  const applySharedSnapshot = useCallback(
    (snapshot) => {
      if (!snapshot || typeof snapshot !== 'object') return;
      isApplyingRemoteSnapshotRef.current = true;
      try {
        foreignFieldsRef.current = pickForeignFields(snapshot);
        if (Array.isArray(snapshot.players) && snapshot.players.length > 0) {
          setPlayers(snapshot.players);
        }
        if (Array.isArray(snapshot.seasons) && snapshot.seasons.length > 0) {
          setSeasons(snapshot.seasons);
        }
      } finally {
        setTimeout(() => {
          isApplyingRemoteSnapshotRef.current = false;
        }, 150);
      }
    },
    [setPlayers, setSeasons]
  );

  const pullSharedState = useCallback(async () => {
    if (supabaseConfig) {
      try {
        setCloudSyncStatus('syncing');
        const endpoint = `${supabaseConfig.url}/rest/v1/${supabaseConfig.table}?id=eq.${encodeURIComponent(
          supabaseConfig.rowId
        )}&select=payload,updated_at`;
        const res = await fetch(endpoint, {
          method: 'GET',
          headers: supabaseHeaders(supabaseConfig, { Accept: 'application/json' }),
          cache: 'no-store',
        });
        if (!res.ok) {
          setCloudSyncStatus('local');
          return;
        }
        const rows = await res.json();
        const row = Array.isArray(rows) ? rows[0] : rows;
        if (row?.payload) {
          applySharedSnapshot(row.payload);
        }
        hasPulledRef.current = true;
        setCloudSyncStatus('live');
      } catch {
        setCloudSyncStatus('local');
      }
      return;
    }

    if (!cloudEndpoint) {
      setCloudSyncStatus('local');
      return;
    }
    try {
      setCloudSyncStatus('syncing');
      const res = await fetch(cloudEndpoint, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        cache: 'no-store',
      });
      if (!res.ok) {
        setCloudSyncStatus('local');
        return;
      }
      const data = await res.json();
      const payload = data?.record || data?.data || data;
      applySharedSnapshot(payload);
      hasPulledRef.current = true;
      setCloudSyncStatus('live');
    } catch {
      setCloudSyncStatus('local');
    }
  }, [supabaseConfig, cloudEndpoint, applySharedSnapshot]);

  const pushSharedState = useCallback(async () => {
    const snapshot = {
      ...foreignFieldsRef.current,
      players,
      seasons,
      updatedAt: Date.now(),
    };

    if (supabaseConfig) {
      try {
        setCloudSyncStatus('syncing');
        const endpoint = `${supabaseConfig.url}/rest/v1/${supabaseConfig.table}?on_conflict=id`;
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: supabaseHeaders(supabaseConfig, {
            'Content-Type': 'application/json',
            Prefer: 'resolution=merge-duplicates,return=minimal',
          }),
          body: JSON.stringify([
            {
              id: supabaseConfig.rowId,
              payload: snapshot,
              updated_at: new Date().toISOString(),
            },
          ]),
        });
        setCloudSyncStatus(res.ok ? 'live' : 'local');
      } catch {
        setCloudSyncStatus('local');
      }
      return;
    }

    if (!cloudEndpoint) return;
    try {
      setCloudSyncStatus('syncing');
      const res = await fetch(cloudEndpoint, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(snapshot),
      });
      setCloudSyncStatus(res.ok ? 'live' : 'local');
    } catch {
      setCloudSyncStatus('local');
    }
  }, [supabaseConfig, cloudEndpoint, players, seasons]);

  // Geteilten Stand beim Start laden
  useEffect(() => {
    pullSharedState();
  }, [pullSharedState]);

  // Supabase Realtime WebSocket-Verbindung für sofortige Updates auf anderen Geräten
  useEffect(() => {
    if (!supabaseConfig || typeof window === 'undefined' || typeof WebSocket !== 'function') {
      return;
    }

    let isClosedIntentionally = false;
    let reconnectTimer = null;
    let heartbeatTimer = null;

    const wsUrl = supabaseConfig.url
      .replace(/^https:\/\//i, 'wss://')
      .replace(/^http:\/\//i, 'ws://');
    const socketUrl = `${wsUrl}/realtime/v1/websocket?apikey=${encodeURIComponent(
      supabaseConfig.anonKey
    )}&vsn=1.0.0`;

    const connectRealtime = () => {
      if (isClosedIntentionally) return;
      try {
        const socket = new WebSocket(socketUrl);
        supabaseRealtimeRef.current = socket;

        socket.onopen = () => {
          setCloudSyncStatus('live');
          const topic = `realtime:public:${supabaseConfig.table}`;
          socket.send(
            JSON.stringify({
              topic,
              event: 'phx_join',
              payload: {
                config: {
                  postgres_changes: [
                    {
                      event: '*',
                      schema: 'public',
                      table: supabaseConfig.table,
                      filter: `id=eq.${supabaseConfig.rowId}`,
                    },
                  ],
                },
              },
              ref: '1',
            })
          );

          heartbeatTimer = setInterval(() => {
            if (socket.readyState === WebSocket.OPEN) {
              socket.send(
                JSON.stringify({
                  topic: 'phoenix',
                  event: 'heartbeat',
                  payload: {},
                  ref: String(Date.now()),
                })
              );
            }
          }, 25000);
        };

        socket.onmessage = (event) => {
          try {
            const msg = JSON.parse(event.data);
            const recordPayload =
              msg?.payload?.data?.record?.payload || msg?.payload?.record?.payload;
            if (recordPayload && !isApplyingRemoteSnapshotRef.current) {
              applySharedSnapshot(recordPayload);
            }
          } catch {
            // Ungültige Heartbeat-/System-Nachrichten ignorieren
          }
        };

        socket.onclose = () => {
          if (heartbeatTimer) clearInterval(heartbeatTimer);
          if (!isClosedIntentionally) {
            reconnectTimer = setTimeout(connectRealtime, 3000);
          }
        };

        socket.onerror = () => {
          if (socket.readyState === WebSocket.OPEN) {
            socket.close();
          }
        };
      } catch {
        // Fallback auf Polling bleibt aktiv
      }
    };

    connectRealtime();

    return () => {
      isClosedIntentionally = true;
      if (heartbeatTimer) clearInterval(heartbeatTimer);
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (supabaseRealtimeRef.current) {
        try {
          supabaseRealtimeRef.current.close();
        } catch {
          // Ignorieren
        }
        supabaseRealtimeRef.current = null;
      }
    };
  }, [supabaseConfig, applySharedSnapshot]);

  // Sofortiger Abgleich zwischen mehreren offenen Tabs/Fenstern desselben Browsers
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.BroadcastChannel !== 'function') {
      return;
    }
    const channel = new window.BroadcastChannel('pingkong_league_live_v1');
    broadcastChannelRef.current = channel;

    channel.onmessage = (event) => {
      const msg = event?.data;
      if (!msg || msg.type !== 'state_snapshot' || !msg.payload) return;
      applySharedSnapshot({ ...foreignFieldsRef.current, ...msg.payload });
    };

    return () => {
      channel.close();
      broadcastChannelRef.current = null;
    };
  }, [applySharedSnapshot]);

  useEffect(() => {
    if (!broadcastChannelRef.current) return;
    try {
      broadcastChannelRef.current.postMessage({
        type: 'state_snapshot',
        payload: { players, seasons },
      });
    } catch {
      // Ignorieren falls Kanal bereits geschlossen
    }
  }, [players, seasons]);

  // Gemeinsamen Cloud-Stand bei Änderungen speichern, sofern Supabase oder Sync-Endpoint aktiv ist
  useEffect(() => {
    if (!supabaseConfig && !cloudEndpoint) return;
    if (!hasPulledRef.current) return;
    if (isApplyingRemoteSnapshotRef.current) return;
    const timer = setTimeout(() => {
      pushSharedState();
    }, 350);
    return () => clearTimeout(timer);
  }, [supabaseConfig, cloudEndpoint, pushSharedState]);

  return { supabaseConfig, cloudSyncStatus, pullSharedState };
}
