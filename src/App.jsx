import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { AddMemberModal } from './components/AddMemberModal';
import { PingkongLogo } from './components/Logo';
import { MemberDetailModal } from './components/MemberDetailModal';
import { PlatformInfoModal } from './components/PlatformInfoModal';
import { PlayerAvatar } from './components/PlayerAvatar';
import { PlayerProfileModal } from './components/PlayerProfileModal';
import { INITIAL_PLAYERS, INITIAL_SEASONS } from './data/demoData';
import { AdminPanelTab } from './features/admin/AdminPanelTab';
import { AuthGateScreen } from './features/auth/AuthGateScreen';
import { LeagueMatchesTab } from './features/league/LeagueMatchesTab';
import { LeagueOverviewTab } from './features/league/LeagueOverviewTab';
import { LeagueStandingsTab } from './features/league/LeagueStandingsTab';
import { LeagueStatusTab } from './features/league/LeagueStatusTab';
import { RecordLeagueMatchModal } from './features/league/RecordLeagueMatchModal';
import { STORAGE_KEYS } from './lib/constants';
import { getDaysRemainingInMonth, getNextMonthLabel } from './lib/dates';
import { computeStandings } from './lib/league';
import { normalizeWhatsAppPhone } from './lib/phone';
import { readStorageJson, writeStorageJson } from './lib/storage';
import { useCloudSync } from './sync/useCloudSync';

// ============================================================================
// HAUPTKOMPONENTE APP
// ============================================================================

export default function App() {
  const [players, setPlayers] = useState(() =>
    readStorageJson(STORAGE_KEYS.players, INITIAL_PLAYERS)
  );
  const [seasons, setSeasons] = useState(() =>
    readStorageJson(STORAGE_KEYS.seasons, INITIAL_SEASONS)
  );
  const [currentUserId, setCurrentUserId] = useState(() =>
    readStorageJson(STORAGE_KEYS.currentUserId, null)
  );
  // 'league' oder 'admin'
  const [world, setWorld] = useState('league');
  const [leagueTab, setLeagueTab] = useState('overview');

  const [showPlatformInfo, setShowPlatformInfo] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [selectedMemberId, setSelectedMemberId] = useState(null);
  const [showAddMemberModal, setShowAddMemberModal] = useState(false);
  const [recordingLeagueMatch, setRecordingLeagueMatch] = useState(null);
  const [toastMessage, setToastMessage] = useState('');
  const toastTimeoutRef = useRef(null);
  const customLogoUrl = '';

  const [adminPinCode, setAdminPinCode] = useState('9999');
  const [isAdminUnlocked, setIsAdminUnlocked] = useState(false);
  const [showAdminPinPrompt, setShowAdminPinPrompt] = useState(false);
  const [adminPinInput, setAdminPinInput] = useState('');
  const [adminPinError, setAdminPinError] = useState('');
  const [adminTab, setAdminTab] = useState('members');
  const lastActiveTimestampRef = useRef(Date.now());

  const { supabaseConfig, pullSharedState } = useCloudSync({
    players,
    seasons,
    setPlayers,
    setSeasons,
  });

  // localStorage-Synchronisation für Kernzustände
  useEffect(() => {
    writeStorageJson(STORAGE_KEYS.players, players);
  }, [players]);

  useEffect(() => {
    writeStorageJson(STORAGE_KEYS.seasons, seasons);
  }, [seasons]);

  useEffect(() => {
    writeStorageJson(STORAGE_KEYS.currentUserId, currentUserId);
  }, [currentUserId]);

  // Seitentitel & Home-Bildschirm App-Icon ("PINGKONG") registrieren
  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.title = 'PINGKONG';

    const upsertMeta = (name, content) => {
      let tag = document.querySelector(`meta[name="${name}"]`);
      if (!tag) {
        tag = document.createElement('meta');
        tag.setAttribute('name', name);
        document.head.appendChild(tag);
      }
      tag.setAttribute('content', content);
    };

    const upsertLink = (rel, href, extraAttrs = {}) => {
      let link = document.querySelector(`link[rel="${rel}"]`);
      if (!link) {
        link = document.createElement('link');
        link.setAttribute('rel', rel);
        document.head.appendChild(link);
      }
      link.setAttribute('href', href);
      Object.entries(extraAttrs).forEach(([k, v]) => link.setAttribute(k, v));
    };

    upsertMeta('apple-mobile-web-app-title', 'PINGKONG');
    upsertMeta('application-name', 'PINGKONG');
    upsertMeta('apple-mobile-web-app-capable', 'yes');
    upsertMeta('mobile-web-app-capable', 'yes');
    upsertMeta('apple-mobile-web-app-status-bar-style', 'black-translucent');
    upsertMeta('theme-color', '#060708');

    let manifestBlobUrl = null;
    try {
      const size = 512;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#060708';
        ctx.fillRect(0, 0, size, size);
        const pngDataUrl = canvas.toDataURL('image/png');
        upsertLink('apple-touch-icon', pngDataUrl, { sizes: '512x512' });
        upsertLink('icon', pngDataUrl, { type: 'image/png', sizes: '512x512' });

        const manifest = {
          name: 'PINGKONG',
          short_name: 'PINGKONG',
          start_url: '.',
          display: 'standalone',
          background_color: '#060708',
          theme_color: '#060708',
        };
        const blob = new Blob([JSON.stringify(manifest)], {
          type: 'application/manifest+json',
        });
        manifestBlobUrl = URL.createObjectURL(blob);
        upsertLink('manifest', manifestBlobUrl);
      }
    } catch {
      // Fallback
    }

    return () => {
      if (manifestBlobUrl) {
        URL.revokeObjectURL(manifestBlobUrl);
      }
    };
  }, []);

  const showToast = useCallback((msg) => {
    if (toastTimeoutRef.current) {
      clearTimeout(toastTimeoutRef.current);
    }
    setToastMessage(msg);
    toastTimeoutRef.current = setTimeout(() => {
      setToastMessage('');
      toastTimeoutRef.current = null;
    }, 2600);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimeoutRef.current) {
        clearTimeout(toastTimeoutRef.current);
      }
    };
  }, []);

  const syncLiveAndAppState = useCallback(
    (notify = false) => {
      pullSharedState();
      if (notify) {
        setTimeout(() => {
          showToast('✓ App aktualisiert');
        }, 300);
      }
    },
    [pullSharedState, showToast]
  );

  // Periodisches Live-Refresh im Hintergrund bei sichtbarem Tab (ergänzend zu Realtime)
  useEffect(() => {
    const livePollInterval = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
        return;
      }
      syncLiveAndAppState(false);
    }, supabaseConfig ? 30000 : 15000);

    return () => clearInterval(livePollInterval);
  }, [syncLiveAndAppState, supabaseConfig]);

  // Auto-Sync bei Rückkehr in die App / Startbildschirm-Resume
  useEffect(() => {
    const handleAppResume = () => {
      if (document.visibilityState === 'hidden') {
        lastActiveTimestampRef.current = Date.now();
        return;
      }
      const awayMs = Date.now() - lastActiveTimestampRef.current;
      lastActiveTimestampRef.current = Date.now();

      if (awayMs > 15 * 60 * 1000 && typeof window !== 'undefined') {
        try {
          window.location.reload();
          return;
        } catch {
          // Fallback auf Sync
        }
      }
      syncLiveAndAppState(awayMs > 20 * 1000);
    };

    const handlePageShow = (event) => {
      if (event.persisted) {
        try {
          window.location.reload();
          return;
        } catch {
          syncLiveAndAppState(true);
        }
      } else {
        syncLiveAndAppState(false);
      }
    };

    document.addEventListener('visibilitychange', handleAppResume);
    window.addEventListener('pageshow', handlePageShow);
    window.addEventListener('focus', handleAppResume);

    return () => {
      document.removeEventListener('visibilitychange', handleAppResume);
      window.removeEventListener('pageshow', handlePageShow);
      window.removeEventListener('focus', handleAppResume);
    };
  }, [syncLiveAndAppState]);

  // Pull-to-Refresh auf Dokumentebene deaktivieren, damit Runterwischen keinen Browser-Reload auslöst
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const prevHtmlOverscroll = document.documentElement.style.overscrollBehaviorY;
    const prevBodyOverscroll = document.body.style.overscrollBehaviorY;
    const prevHtmlOverscrollShorthand = document.documentElement.style.overscrollBehavior;
    const prevBodyOverscrollShorthand = document.body.style.overscrollBehavior;

    document.documentElement.style.overscrollBehaviorY = 'none';
    document.body.style.overscrollBehaviorY = 'none';
    document.documentElement.style.overscrollBehavior = 'none';
    document.body.style.overscrollBehavior = 'none';

    return () => {
      document.documentElement.style.overscrollBehaviorY = prevHtmlOverscroll;
      document.body.style.overscrollBehaviorY = prevBodyOverscroll;
      document.documentElement.style.overscrollBehavior = prevHtmlOverscrollShorthand;
      document.body.style.overscrollBehavior = prevBodyOverscrollShorthand;
    };
  }, []);

  const playersById = useMemo(() => {
    const map = {};
    players.forEach((p) => {
      map[p.id] = p;
    });
    return map;
  }, [players]);

  const currentUser = currentUserId ? playersById[currentUserId] || null : null;

  const activeSeason = useMemo(
    () => seasons.find((s) => s.status === 'active') || seasons[seasons.length - 1],
    [seasons]
  );

  const viewedSeason = activeSeason;

  const daysRemaining = useMemo(() => getDaysRemainingInMonth(), []);
  const isEndOfMonthReminderWindow = daysRemaining <= 3;

  const openLeagueMatchesCount = useMemo(() => {
    if (!currentUser) return 0;
    return activeSeason.matches.filter(
      (m) =>
        m.score1 === null &&
        (m.player1Id === currentUser.id || m.player2Id === currentUser.id)
    ).length;
  }, [activeSeason, currentUser]);

  const nextOpenLeagueMatch = useMemo(() => {
    if (!currentUser) return null;
    return (
      activeSeason.matches.find(
        (m) =>
          m.score1 === null &&
          (m.player1Id === currentUser.id || m.player2Id === currentUser.id)
      ) || null
    );
  }, [activeSeason, currentUser]);

  if (!currentUser) {
    return (
      <>
        <AuthGateScreen
          players={players}
          activeSeason={activeSeason}
          onSelectProfile={(id) => {
            setCurrentUserId(id);
            setWorld('league');
            setLeagueTab('overview');
            showToast(`Willkommen zurück, ${playersById[id]?.nickname || ''}!`);
          }}
          onRegisterProfile={(newPlayer, leagueId) => {
            setPlayers((prev) => [...prev, newPlayer]);
            setSeasons((prev) =>
              prev.map((s) => {
                if (s.id !== activeSeason.id) return s;
                if (leagueId) {
                  const targetLeague = s.leagues.find((l) => l.id === leagueId);
                  const addedMatches = (targetLeague?.playerIds || []).map((otherId) => ({
                    id: `m-reg-${Date.now()}-${otherId}`,
                    leagueId,
                    player1Id: otherId,
                    player2Id: newPlayer.id,
                    score1: null,
                    score2: null,
                  }));
                  return {
                    ...s,
                    leagues: s.leagues.map((l) =>
                      l.id === leagueId
                        ? { ...l, playerIds: [...l.playerIds, newPlayer.id] }
                        : l
                    ),
                    matches: [...s.matches, ...addedMatches],
                  };
                }
                return {
                  ...s,
                  pausedPlayerIds: Array.from(new Set([...s.pausedPlayerIds, newPlayer.id])),
                };
              })
            );
            setCurrentUserId(newPlayer.id);
            setWorld('league');
            setLeagueTab('overview');
            showToast(
              newPlayer.leagueStartNextMonth
                ? `Profil ${newPlayer.nickname} erstellt – Liga-Start auf nächsten Monat vorgemerkt!`
                : `Profil ${newPlayer.nickname} mit PIN erstellt!`
            );
          }}
          onOpenPlatformInfo={() => setShowPlatformInfo(true)}
          customLogoUrl={customLogoUrl}
        />
        {showPlatformInfo && (
          <PlatformInfoModal onClose={() => setShowPlatformInfo(false)} />
        )}
      </>
    );
  }

  const currentUserLeague = activeSeason.leagues.find((l) =>
    l.playerIds.includes(currentUser.id)
  );
  const isCurrentUserPaused = activeSeason.pausedPlayerIds.includes(currentUser.id);

  const handleUpdatePlayer = (updated) => {
    const cleaned = {
      ...updated,
      phone: normalizeWhatsAppPhone(updated.phone),
    };
    setPlayers((prev) => prev.map((p) => (p.id === cleaned.id ? cleaned : p)));
    showToast('Stammdaten gespeichert');
  };

  const handleAddMember = (newPlayer, leagueId) => {
    const cleanedPlayer = {
      ...newPlayer,
      phone: normalizeWhatsAppPhone(newPlayer.phone),
    };
    setPlayers((prev) => [...prev, cleanedPlayer]);
    if (leagueId) {
      setSeasons((prev) =>
        prev.map((s) =>
          s.id !== activeSeason.id
            ? s
            : {
                ...s,
                leagues: s.leagues.map((l) =>
                  l.id === leagueId
                    ? { ...l, playerIds: [...l.playerIds, cleanedPlayer.id] }
                    : l
                ),
              }
        )
      );
    }
    setShowAddMemberModal(false);
    showToast(`${cleanedPlayer.nickname} wurde hinzugefügt`);
  };

  const handleTogglePauseCurrentUser = () => {
    setSeasons((prev) =>
      prev.map((s) => {
        if (s.id !== activeSeason.id) return s;
        const alreadyPaused = s.pausedPlayerIds.includes(currentUser.id);
        if (alreadyPaused) {
          const targetLeague = s.leagues[s.leagues.length - 1];
          return {
            ...s,
            pausedPlayerIds: s.pausedPlayerIds.filter((id) => id !== currentUser.id),
            leagues: s.leagues.map((l) =>
              l.id === targetLeague?.id
                ? {
                    ...l,
                    playerIds: Array.from(new Set([...l.playerIds, currentUser.id])),
                  }
                : l
            ),
          };
        }
        return {
          ...s,
          pausedPlayerIds: Array.from(new Set([...s.pausedPlayerIds, currentUser.id])),
          leagues: s.leagues.map((l) => ({
            ...l,
            playerIds: l.playerIds.filter((id) => id !== currentUser.id),
          })),
        };
      })
    );
    showToast(isCurrentUserPaused ? 'Wieder aktiv gemeldet' : 'Für diesen Monat pausiert');
  };

  const handleOpenAdmin = () => {
    if (isAdminUnlocked) {
      setWorld('admin');
    } else {
      setAdminPinInput('');
      setAdminPinError('');
      setShowAdminPinPrompt(true);
    }
  };

  const handleAdminPinChange = (raw) => {
    const cleaned = raw.replace(/\D/g, '').slice(0, 4);
    setAdminPinInput(cleaned);
    if (adminPinError) setAdminPinError('');
    if (cleaned.length === 4) {
      if (cleaned === adminPinCode) {
        setIsAdminUnlocked(true);
        setShowAdminPinPrompt(false);
        setAdminPinInput('');
        setWorld('admin');
        showToast('Admin-Bereich freigeschaltet');
      } else {
        setAdminPinError('Falscher Admin-PIN.');
      }
    }
  };

  const handleAdminAssignPlayerLeague = (playerId, targetLeagueId) => {
    setSeasons((prev) =>
      prev.map((s) => {
        if (s.id !== activeSeason.id) return s;

        const cleanedLeagues = s.leagues.map((l) => ({
          ...l,
          playerIds: l.playerIds.filter((id) => id !== playerId),
        }));

        if (!targetLeagueId || targetLeagueId === 'paused') {
          return {
            ...s,
            leagues: cleanedLeagues,
            pausedPlayerIds: Array.from(new Set([...s.pausedPlayerIds, playerId])),
            matches: s.matches.filter(
              (m) => m.player1Id !== playerId && m.player2Id !== playerId
            ),
          };
        }

        const updatedLeagues = cleanedLeagues.map((l) =>
          l.id === targetLeagueId
            ? { ...l, playerIds: [...l.playerIds, playerId] }
            : l
        );

        const targetLeague = updatedLeagues.find((l) => l.id === targetLeagueId);
        const existingMatches = s.matches.filter(
          (m) =>
            m.leagueId !== targetLeagueId ||
            (targetLeague.playerIds.includes(m.player1Id) &&
              targetLeague.playerIds.includes(m.player2Id))
        );

        const addedMatches = [];
        if (targetLeague) {
          targetLeague.playerIds.forEach((otherId) => {
            if (otherId === playerId) return;
            const alreadyExists = existingMatches.some(
              (m) =>
                m.leagueId === targetLeagueId &&
                ((m.player1Id === playerId && m.player2Id === otherId) ||
                  (m.player1Id === otherId && m.player2Id === playerId))
            );
            if (!alreadyExists) {
              addedMatches.push({
                id: `m-adm-${Date.now()}-${otherId}`,
                leagueId: targetLeagueId,
                player1Id: otherId,
                player2Id: playerId,
                score1: null,
                score2: null,
              });
            }
          });
        }

        return {
          ...s,
          leagues: updatedLeagues,
          pausedPlayerIds: s.pausedPlayerIds.filter((id) => id !== playerId),
          matches: [...existingMatches, ...addedMatches],
        };
      })
    );

    setPlayers((prev) =>
      prev.map((p) =>
        p.id === playerId
          ? { ...p, connectOnly: !targetLeagueId || targetLeagueId === 'paused' }
          : p
      )
    );
    showToast('Liga-Zuteilung aktualisiert');
  };

  const handleAdminCreateLeague = (leagueName) => {
    const trimmed = leagueName.trim();
    if (!trimmed) return;
    setSeasons((prev) =>
      prev.map((s) => {
        if (s.id !== activeSeason.id) return s;
        const nextTier = s.leagues.length + 1;
        return {
          ...s,
          leagues: [
            ...s.leagues,
            {
              id: `${s.id}-l${nextTier}-${Date.now()}`,
              name: trimmed,
              tier: nextTier,
              playerIds: [],
            },
          ],
        };
      })
    );
    showToast(`${trimmed} erstellt`);
  };

  const handleAdminDeletePlayer = (playerId) => {
    if (playerId === currentUser.id) {
      showToast('Eigenes aktives Profil kann nicht gelöscht werden');
      return;
    }
    setPlayers((prev) => prev.filter((p) => p.id !== playerId));
    setSeasons((prev) =>
      prev.map((s) => ({
        ...s,
        leagues: s.leagues.map((l) => ({
          ...l,
          playerIds: l.playerIds.filter((id) => id !== playerId),
        })),
        pausedPlayerIds: s.pausedPlayerIds.filter((id) => id !== playerId),
        matches: s.matches.filter(
          (m) => m.player1Id !== playerId && m.player2Id !== playerId
        ),
      }))
    );
    showToast('Mitglied entfernt');
  };

  const handleAdminResetLeagueMatch = (matchId) => {
    setSeasons((prev) =>
      prev.map((s) =>
        s.id !== activeSeason.id
          ? s
          : {
              ...s,
              matches: s.matches.map((m) =>
                m.id === matchId ? { ...m, score1: null, score2: null } : m
              ),
            }
      )
    );
    showToast('Liga-Resultat zurückgesetzt');
  };

  const handleSaveLeagueMatchScore = (matchId, score1, score2) => {
    setSeasons((prev) =>
      prev.map((s) =>
        s.id !== activeSeason.id
          ? s
          : {
              ...s,
              matches: s.matches.map((m) =>
                m.id === matchId ? { ...m, score1, score2 } : m
              ),
            }
      )
    );
    setRecordingLeagueMatch(null);
    showToast('Liga-Resultat eingetragen');
  };

  const handleAdvanceMonth = () => {
    const sortedLeagues = [...activeSeason.leagues].sort((a, b) => a.tier - b.tier);
    const standingsByTier = sortedLeagues.map((l) => ({
      league: l,
      rows: computeStandings(l, activeSeason.matches, playersById),
    }));

    const nextRosters = standingsByTier.map((item) => item.rows.map((r) => r.playerId));

    for (let i = 0; i < standingsByTier.length - 1; i += 1) {
      const upper = nextRosters[i];
      const lower = nextRosters[i + 1];
      if (upper.length >= 2 && lower.length >= 2) {
        const relegated = upper[upper.length - 1];
        const promoted = lower[0];
        nextRosters[i] = [...upper.slice(0, -1), promoted];
        nextRosters[i + 1] = [relegated, ...lower.slice(1)];
      }
    }

    const nextLabel = getNextMonthLabel(activeSeason.label);
    const nextId = `season-${Date.now()}`;
    const nextMonthStarters = players.filter((p) => p.leagueStartNextMonth);
    const nextMonthStarterIds = new Set(nextMonthStarters.map((p) => p.id));

    const newLeagues = sortedLeagues.map((l, idx) => {
      const joiningInThisTier = nextMonthStarters
        .filter((p) =>
          p.preferredLeagueId
            ? p.preferredLeagueId === l.id
            : idx === sortedLeagues.length - 1
        )
        .map((p) => p.id);

      return {
        id: `${nextId}-l${l.tier}`,
        name: l.name,
        tier: l.tier,
        playerIds: Array.from(new Set([...nextRosters[idx], ...joiningInThisTier])),
      };
    });

    const newMatches = [];
    newLeagues.forEach((l) => {
      for (let i = 0; i < l.playerIds.length; i += 1) {
        for (let j = i + 1; j < l.playerIds.length; j += 1) {
          newMatches.push({
            id: `m-${nextId}-${l.tier}-${i}-${j}`,
            leagueId: l.id,
            player1Id: l.playerIds[i],
            player2Id: l.playerIds[j],
            score1: null,
            score2: null,
          });
        }
      }
    });

    const newSeason = {
      id: nextId,
      label: nextLabel,
      shortLabel: nextLabel.slice(0, 3) + ' ' + nextLabel.slice(-2),
      status: 'active',
      leagues: newLeagues,
      pausedPlayerIds: activeSeason.pausedPlayerIds.filter(
        (id) => !nextMonthStarterIds.has(id)
      ),
      matches: newMatches,
    };

    if (nextMonthStarterIds.size > 0) {
      setPlayers((prev) =>
        prev.map((p) =>
          nextMonthStarterIds.has(p.id)
            ? { ...p, leagueStartNextMonth: false }
            : p
        )
      );
    }

    setSeasons((prev) =>
      prev
        .map((s) => (s.id === activeSeason.id ? { ...s, status: 'completed' } : s))
        .concat(newSeason)
    );
    showToast(`${nextLabel} mit Auf-/Abstieg gestartet!`);
  };

  return (
    <div className="min-h-screen overscroll-none bg-[#060708] pb-24 text-[#F3F4F6] antialiased selection:bg-[#DE754B] selection:text-[#060708]">
      <header className="sticky top-0 z-30 border-b border-[#22252B] bg-[#060708]/95 backdrop-blur-md">
        <div className="mx-auto max-w-2xl px-4 pt-3 pb-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setWorld('league');
                  setLeagueTab('overview');
                }}
                className="flex items-center gap-2.5 text-left"
              >
                <div className="hidden h-10 w-10 items-center justify-center overflow-hidden rounded-xl border border-[#2B2F37] bg-[#0C0D10] p-1 text-[#DE754B] sm:flex">
                  {customLogoUrl ? (
                    <img
                      src={customLogoUrl}
                      alt="PINGKONG Signet"
                      className="h-full w-full object-contain"
                    />
                  ) : (
                    <PingkongLogo className="h-full w-full" accentHead={false} />
                  )}
                </div>
                <div>
                  <div className="text-sm font-black tracking-[0.14em] text-[#F4ECC2] uppercase">
                    PINGKONG
                  </div>
                  <div className="text-[10px] font-bold tracking-[0.16em] text-[#DE754B] uppercase">
                    LEAGUE
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setShowPlatformInfo(true)}
                title="Wie funktioniert die Liga?"
                aria-label="Wie funktioniert die Liga?"
                className="hidden h-7 w-7 items-center justify-center rounded-full bg-[#15171B] text-xs font-black text-[#F4ECC2] ring-1 ring-[#2B2F37] transition hover:border-[#DE754B] hover:text-[#DE754B] sm:flex"
              >
                i
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <div className="flex items-center overflow-hidden rounded-full border border-[#2B2F37] bg-[#15171B]">
                <button
                  type="button"
                  onClick={() => setShowProfileModal(true)}
                  title="Mein Profil anzeigen"
                  className="flex items-center gap-2 py-1.5 pl-3 pr-3 text-xs font-bold text-[#F4ECC2] transition hover:bg-[#1E2127] sm:pl-1.5"
                >
                  <span className="hidden sm:inline-flex">
                    <PlayerAvatar
                      player={currentUser}
                      sizeClass="h-6 w-6 text-[10px]"
                      isConnectAccent={currentUser.connectOnly}
                    />
                  </span>
                  <span className="max-w-[96px] truncate">{currentUser.nickname}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setCurrentUserId(null)}
                  title="Abmelden & zur Startseite"
                  aria-label="Abmelden"
                  className="flex items-center justify-center border-l border-[#2E323B] px-2.5 py-2 text-[#D1D5DB] transition hover:bg-rose-950/40 hover:text-rose-300 sm:px-3"
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="h-4 w-4"
                  >
                    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                    <polyline points="16 17 21 12 16 7" />
                    <line x1="21" y1="12" x2="9" y2="12" />
                  </svg>
                </button>
              </div>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-2.5 sm:mt-2.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setWorld('league')}
              className={`relative flex items-center justify-between rounded-2xl px-4 py-4 text-left transition sm:rounded-xl sm:px-3.5 sm:py-2 ${
                world === 'league'
                  ? 'bg-[#DE754B] text-[#060708] shadow-lg shadow-[#DE754B]/25 ring-1 ring-[#F4ECC2]/40'
                  : 'bg-[#14161A] text-[#D1D5DB] ring-1 ring-[#DE754B]/45 hover:bg-[#231611]'
              }`}
            >
              <div>
                <div className="text-base font-black tracking-wide uppercase sm:text-xs">
                  LEAGUE
                </div>
                <div
                  className={`text-xs font-semibold sm:text-[10px] sm:font-medium ${
                    world === 'league' ? 'text-[#060708]/85' : 'text-[#9CA3AF]'
                  }`}
                >
                  {viewedSeason.shortLabel} ·{' '}
                  {currentUserLeague
                    ? currentUserLeague.name
                    : isCurrentUserPaused
                    ? 'Pausiert'
                    : 'Info'}
                </div>
              </div>
              {openLeagueMatchesCount > 0 ? (
                <span
                  className={`rounded-full px-3 py-1 text-xs font-black sm:px-2 sm:py-0.5 sm:text-[10px] ${
                    world === 'league'
                      ? 'bg-[#060708] text-[#F4ECC2]'
                      : 'bg-[#2C1912] text-[#F4ECC2] ring-1 ring-[#DE754B]/45'
                  }`}
                >
                  {openLeagueMatchesCount} offen
                </span>
              ) : (
                <span
                  className={`rounded-full px-3 py-1 text-xs font-black sm:px-2 sm:py-0.5 sm:text-[10px] ${
                    world === 'league'
                      ? 'bg-[#060708] text-[#F4ECC2]'
                      : 'bg-[#2C1912] text-[#DE754B]'
                  }`}
                >
                  COMPETITION
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {toastMessage && (
        <div className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-full border border-[#DE754B]/60 bg-[#15171B] px-4 py-2 text-xs font-bold text-[#F4ECC2] shadow-2xl">
          {toastMessage}
        </div>
      )}

      <main className="mx-auto max-w-2xl px-4 pt-4">
        {world === 'admin' && (
          <AdminPanelTab
            adminTab={adminTab}
            setAdminTab={setAdminTab}
            players={players}
            playersById={playersById}
            currentUser={currentUser}
            activeSeason={activeSeason}
            viewedSeason={viewedSeason}
            adminPinCode={adminPinCode}
            onChangeAdminPin={(newPin) => {
              setAdminPinCode(newPin);
              showToast('Admin-PIN geändert');
            }}
            onLockAdmin={() => {
              setIsAdminUnlocked(false);
              setWorld('league');
              showToast('Admin-Bereich gesperrt');
            }}
            onOpenAddMember={() => setShowAddMemberModal(true)}
            onBulkImportMembers={(importedPlayers) => {
              setPlayers((prev) => [...prev, ...importedPlayers]);
              setSeasons((prev) =>
                prev.map((s) =>
                  s.id !== activeSeason.id
                    ? s
                    : {
                        ...s,
                        pausedPlayerIds: Array.from(
                          new Set([
                            ...s.pausedPlayerIds,
                            ...importedPlayers.map((p) => p.id),
                          ])
                        ),
                      }
                )
              );
              showToast(`${importedPlayers.length} Mitglieder importiert!`);
            }}
            onUpdatePlayer={handleUpdatePlayer}
            onDeletePlayer={handleAdminDeletePlayer}
            onAssignPlayerLeague={handleAdminAssignPlayerLeague}
            onCreateLeague={handleAdminCreateLeague}
            onAdvanceMonth={handleAdvanceMonth}
            onSelectMatchToRecord={(m) => setRecordingLeagueMatch(m)}
            onResetLeagueMatch={handleAdminResetLeagueMatch}
          />
        )}

        {world === 'league' && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-[#DE754B]/35 bg-[#14161A] p-3 shadow-lg shadow-black/25">
              <div className="mb-2.5 flex items-center justify-between px-0.5">
                <span className="text-[10px] font-black uppercase tracking-[0.14em] text-[#DE754B]">
                  Schnellaktionen
                </span>
                <span className="text-[10px] font-medium text-[#8E95A2]">
                  {activeSeason.label}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => {
                    if (nextOpenLeagueMatch) {
                      setRecordingLeagueMatch(nextOpenLeagueMatch);
                    } else {
                      setLeagueTab('matches');
                    }
                  }}
                  className="flex items-center justify-between gap-2 rounded-xl border border-[#DE754B]/50 bg-[#291711]/75 px-3.5 py-3 text-left text-xs font-black text-[#F3F4F6] transition hover:border-[#DE754B] hover:bg-[#331C14]"
                >
                  <div className="min-w-0">
                    <div className="truncate">Resultat eintragen</div>
                    <div className="mt-0.5 truncate text-[10px] font-medium text-[#F4ECC2]/80">
                      {nextOpenLeagueMatch
                        ? `vs. ${
                            playersById[
                              nextOpenLeagueMatch.player1Id === currentUser.id
                                ? nextOpenLeagueMatch.player2Id
                                : nextOpenLeagueMatch.player1Id
                            ]?.nickname || 'Gegner'
                          } · Sätze erfassen`
                        : `${openLeagueMatchesCount} offen · Zu meinen Spielen`}
                    </div>
                  </div>
                  <span className="shrink-0 rounded-lg bg-[#DE754B] px-2 py-1 text-[10px] font-black text-[#060708]">
                    + Sätze
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setLeagueTab('standings')}
                  className="flex items-center justify-between gap-2 rounded-xl border border-[#2B2F37] bg-[#0F1114] px-3.5 py-3 text-left text-xs font-black text-[#F3F4F6] transition hover:border-[#DE754B] hover:bg-[#191C21]"
                >
                  <div className="min-w-0">
                    <div className="truncate">Tabelle</div>
                    <div className="mt-0.5 truncate text-[10px] font-medium text-[#8E95A2]">
                      {currentUserLeague
                        ? `${currentUserLeague.name} · Gruppen & Ränge`
                        : 'Alle Ligen & Gruppen ansehen'}
                    </div>
                  </div>
                  <span className="shrink-0 text-sm font-black text-[#DE754B]">
                    →
                  </span>
                </button>
              </div>
            </div>

            {isEndOfMonthReminderWindow && (
              <div className="rounded-2xl border border-amber-500/40 bg-amber-950/25 p-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-black uppercase tracking-wider text-amber-300">
                      ⏰ Noch {daysRemaining} {daysRemaining === 1 ? 'Tag' : 'Tage'} bis Monatsende
                    </div>
                    <p className="mt-0.5 text-xs text-[#E5E7EB]">
                      {openLeagueMatchesCount > 0
                        ? `Du hast noch ${openLeagueMatchesCount} offene Liga-Partie(n) in ${activeSeason.label}.`
                        : `Alle deine Liga-Partien im ${activeSeason.label} sind eingetragen!`}
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div className="grid grid-cols-4 gap-1 rounded-xl bg-[#14161A] p-1 ring-1 ring-[#DE754B]/25">
              {[
                { id: 'overview', label: 'Übersicht' },
                { id: 'matches', label: 'Meine Spiele' },
                { id: 'standings', label: 'Tabelle' },
                { id: 'status', label: 'Monats-Status' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setLeagueTab(t.id)}
                  className={`truncate rounded-lg px-1 py-2 text-[11px] font-bold transition sm:text-xs ${
                    leagueTab === t.id
                      ? 'bg-[#DE754B] text-[#060708]'
                      : 'text-[#8E95A2] hover:text-[#F4ECC2]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {leagueTab === 'overview' && (
              <LeagueOverviewTab
                season={activeSeason}
                currentUser={currentUser}
                playersById={playersById}
                daysRemaining={daysRemaining}
                isCurrentUserPaused={isCurrentUserPaused}
                onNavigateTab={(tab) => setLeagueTab(tab)}
                onSelectMatchToRecord={(m) => setRecordingLeagueMatch(m)}
              />
            )}

            {leagueTab === 'matches' && (
              <LeagueMatchesTab
                season={activeSeason}
                currentUser={currentUser}
                playersById={playersById}
                isEndOfMonthReminderWindow={isEndOfMonthReminderWindow}
                daysRemaining={daysRemaining}
                onSelectMatchToRecord={(m) => setRecordingLeagueMatch(m)}
              />
            )}

            {leagueTab === 'standings' && (
              <LeagueStandingsTab
                season={activeSeason}
                playersById={playersById}
                currentUser={currentUser}
                onSelectMatchToRecord={(m) => setRecordingLeagueMatch(m)}
                onSelectMember={(memberId) => setSelectedMemberId(memberId)}
              />
            )}

            {leagueTab === 'status' && (
              <LeagueStatusTab
                season={activeSeason}
                currentUser={currentUser}
                players={players}
                isCurrentUserPaused={isCurrentUserPaused}
                onTogglePause={handleTogglePauseCurrentUser}
                onOpenAddMember={() => setShowAddMemberModal(true)}
              />
            )}
          </div>
        )}

      </main>

      <footer className="mx-auto mt-10 max-w-2xl border-t border-[#1D2026] px-4 pt-4 pb-6">
        <div className="flex items-center justify-between text-[11px] text-[#6B7280]">
          <button
            type="button"
            onClick={() => setShowPlatformInfo(true)}
            className="inline-flex items-center gap-1.5 font-semibold text-[#8E95A2] transition hover:text-[#F4ECC2]"
          >
            <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#1C1F26] text-[10px] font-black text-[#DE754B]">
              i
            </span>
            <span>So funktioniert die Liga</span>
          </button>

          <button
            type="button"
            onClick={handleOpenAdmin}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-bold transition ${
              world === 'admin'
                ? 'bg-[#DE754B] text-[#060708]'
                : 'bg-[#14161A] text-[#9CA3AF] ring-1 ring-[#24272E] hover:border-[#DE754B] hover:text-[#F4ECC2]'
            }`}
          >
            <span>🛡️</span>
            <span>Club-Admin</span>
          </button>
        </div>
      </footer>

      {showPlatformInfo && (
        <PlatformInfoModal onClose={() => setShowPlatformInfo(false)} />
      )}

      {selectedMemberId && playersById[selectedMemberId] && (
        <MemberDetailModal
          player={playersById[selectedMemberId]}
          currentUser={currentUser}
          playersById={playersById}
          activeSeason={activeSeason}
          seasons={seasons}
          onClose={() => setSelectedMemberId(null)}
        />
      )}

      {showProfileModal && (
        <PlayerProfileModal
          currentUser={currentUser}
          onLogout={() => {
            setShowProfileModal(false);
            setCurrentUserId(null);
          }}
          onSave={handleUpdatePlayer}
          onClose={() => setShowProfileModal(false)}
        />
      )}

      {showAddMemberModal && (
        <AddMemberModal
          activeSeason={activeSeason}
          onAdd={handleAddMember}
          onClose={() => setShowAddMemberModal(false)}
        />
      )}

      {recordingLeagueMatch && (
        <RecordLeagueMatchModal
          match={recordingLeagueMatch}
          player1={playersById[recordingLeagueMatch.player1Id]}
          player2={playersById[recordingLeagueMatch.player2Id]}
          onSave={handleSaveLeagueMatchScore}
          onClose={() => setRecordingLeagueMatch(null)}
        />
      )}

      {showAdminPinPrompt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm">
          <div className="w-full max-w-xs space-y-3 rounded-2xl border border-[#DE754B]/45 bg-[#14161A] p-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-base">🛡️</span>
                <h3 className="text-sm font-black text-[#F4ECC2]">
                  Club-Admin Zugang
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowAdminPinPrompt(false)}
                className="rounded-lg bg-[#202329] px-2 py-1 text-xs font-bold text-[#9CA3AF]"
              >
                ✕
              </button>
            </div>

            <p className="text-[11px] text-[#9CA3AF]">
              Bitte 4-stelligen Admin-PIN eingeben, um Mitglieder, Ligen und
              Resultate zu verwalten.
            </p>

            <input
              type="password"
              inputMode="numeric"
              maxLength={4}
              autoFocus
              value={adminPinInput}
              onChange={(e) => handleAdminPinChange(e.target.value)}
              placeholder="••••"
              className="w-full rounded-xl border border-[#2B2F37] bg-[#0F1114] px-3 py-2.5 text-center text-base font-black tracking-[0.4em] text-[#F4ECC2]"
            />

            {adminPinError && (
              <div className="rounded-xl border border-rose-500/40 bg-rose-950/30 px-3 py-1.5 text-center text-[11px] font-bold text-rose-300">
                {adminPinError}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
