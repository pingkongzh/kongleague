import { useState, useEffect, useMemo, useRef } from 'react';
import { HallSchedulePicker } from '../../components/HallSchedulePicker';
import { PingkongFullLogo } from '../../components/Logo';
import { PlayerAvatar } from '../../components/PlayerAvatar';
import { WhatsAppPhoneField } from '../../components/WhatsAppPhoneField';
import { DAYS_OF_WEEK, LANGUAGE_OPTIONS, PLAYSTYLE_OPTIONS, STT_LEVEL_OPTIONS } from '../../lib/constants';
import { validateWhatsAppPhone } from '../../lib/phone';
import { generateFunnyNickname } from '../../lib/players';

// ============================================================================
// AUTH / REGISTRIERUNG (KEINE VORAUSGEWÄHLTEN HALLENTAGE)
// ============================================================================

export function AuthGateScreen({
  players,
  activeSeason,
  onSelectProfile,
  onRegisterProfile,
  onOpenPlatformInfo,
  customLogoUrl,
}) {
  const [mode, setMode] = useState('select');
  const [search, setSearch] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [nickname, setNickname] = useState('');
  const [phone, setPhone] = useState('');
  const [sttClass, setSttClass] = useState('Hobby');
  const [playstyle, setPlaystyle] = useState('Allround');
  const [language, setLanguage] = useState('Deutsch');
  const [pin, setPin] = useState('');
  const [pinConfirm, setPinConfirm] = useState('');
  const [formError, setFormError] = useState('');
  // Alle neuen Profile nehmen an der Liga teil (Connect entfällt im MVP)
  const connectOnly = false;
  const [leagueJoinTiming, setLeagueJoinTiming] = useState('next');
  const [avatarUrl, setAvatarUrl] = useState('');
  // Bewusst leer: keine vorausgewählten Hallentage bei der Registrierung
  const [hallSchedule, setHallSchedule] = useState({});

  const [pendingProfile, setPendingProfile] = useState(null);
  const [loginPin, setLoginPin] = useState('');
  const [loginPinError, setLoginPinError] = useState('');
  const [viewportBox, setViewportBox] = useState({ height: null, offsetTop: 0 });
  const pinInputRef = useRef(null);

  useEffect(() => {
    if (!(mode === 'select' && pendingProfile)) {
      setViewportBox({ height: null, offsetTop: 0 });
      return;
    }

    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;
    const prevBodyPosition = document.body.style.position;
    const prevBodyWidth = document.body.style.width;
    const prevBodyTop = document.body.style.top;
    const prevBodyOverscroll = document.body.style.overscrollBehavior;

    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    document.body.style.position = 'fixed';
    document.body.style.width = '100%';
    document.body.style.top = '0px';
    document.body.style.overscrollBehavior = 'none';

    const lockScroll = () => {
      if (window.scrollY !== 0 || window.scrollX !== 0) {
        window.scrollTo(0, 0);
      }
    };

    const preventTouchMove = (e) => {
      e.preventDefault();
    };

    const updateViewport = () => {
      lockScroll();
      const vv = window.visualViewport;
      if (vv) {
        setViewportBox({ height: vv.height, offsetTop: vv.offsetTop });
      } else {
        setViewportBox({ height: window.innerHeight, offsetTop: 0 });
      }
    };

    updateViewport();
    const t1 = setTimeout(updateViewport, 120);
    const t2 = setTimeout(updateViewport, 320);

    const vv = window.visualViewport;
    if (vv) {
      vv.addEventListener('resize', updateViewport);
      vv.addEventListener('scroll', updateViewport);
    }
    window.addEventListener('resize', updateViewport);
    window.addEventListener('scroll', lockScroll, { passive: true });
    document.addEventListener('touchmove', preventTouchMove, { passive: false });

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      if (vv) {
        vv.removeEventListener('resize', updateViewport);
        vv.removeEventListener('scroll', updateViewport);
      }
      window.removeEventListener('resize', updateViewport);
      window.removeEventListener('scroll', lockScroll);
      document.removeEventListener('touchmove', preventTouchMove);

      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
      document.body.style.position = prevBodyPosition;
      document.body.style.width = prevBodyWidth;
      document.body.style.top = prevBodyTop;
      document.body.style.overscrollBehavior = prevBodyOverscroll;
    };
  }, [mode, pendingProfile]);

  const filteredPlayers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return players;
    return players.filter((p) =>
      `${p.nickname} ${p.firstName} ${p.lastName} ${p.sttClass || ''}`
        .toLowerCase()
        .includes(q)
    );
  }, [players, search]);

  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setAvatarUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleRegisterSubmit = (e) => {
    e.preventDefault();
    setFormError('');

    if (!avatarUrl) {
      setFormError('Bitte ein Profilfoto hochladen, damit dich alle in der Halle erkennen.');
      return;
    }
    if (!firstName.trim()) {
      setFormError('Bitte Vorname eingeben.');
      return;
    }
    if (!lastName.trim()) {
      setFormError('Bitte Nachname eingeben.');
      return;
    }
    if (!nickname.trim()) {
      setFormError('Bitte Nickname eingeben.');
      return;
    }
    const phoneCheck = validateWhatsAppPhone(phone);
    if (!phoneCheck.valid) {
      setFormError(phoneCheck.error);
      return;
    }
    const activeDays = DAYS_OF_WEEK.filter(
      (d) => Array.isArray(hallSchedule[d]) && hallSchedule[d].length > 0
    );
    if (activeDays.length === 0) {
      setFormError('Bitte mindestens einen typischen Hallentag mit Tageszeit auswählen.');
      return;
    }
    if (!/^\d{4}$/.test(pin)) {
      setFormError('Bitte einen 4-stelligen Zahlen-PIN (z. B. 4821) definieren.');
      return;
    }
    if (pin !== pinConfirm) {
      setFormError('Die beiden PIN-Eingaben stimmen nicht überein.');
      return;
    }

    const newPlayer = {
      id: `p-${Date.now()}`,
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      nickname: nickname.trim(),
      pin,
      avatarUrl,
      phone: phoneCheck.normalized,
      sttClass,
      playstyle,
      language,
      connectOnly,
      leagueStartNextMonth: !connectOnly && leagueJoinTiming === 'next',
      isNewMember: true,
      joinedLabel: 'Nov 2026',
      typicalHallDays: activeDays,
      hallSchedule,
    };

    const defaultEntryLeagueId =
      [...activeSeason.leagues].sort((a, b) => b.tier - a.tier)[0]?.id ||
      activeSeason.leagues[0]?.id ||
      '';

    onRegisterProfile(
      newPlayer,
      !connectOnly && leagueJoinTiming === 'current' ? defaultEntryLeagueId : ''
    );
  };

  const verifyPinAndUnlock = (profile, enteredPin) => {
    if (!profile) return;
    const expectedPin = profile.pin || '1234';
    if (enteredPin !== expectedPin) {
      setLoginPinError('Falscher PIN. Bitte erneut versuchen.');
      return;
    }
    setLoginPinError('');
    const targetId = profile.id;
    setPendingProfile(null);
    setLoginPin('');
    onSelectProfile(targetId);
  };

  const handlePinInputChange = (rawValue) => {
    const cleaned = rawValue.replace(/\D/g, '').slice(0, 4);
    setLoginPin(cleaned);
    if (loginPinError) setLoginPinError('');
    if (cleaned.length === 4 && pendingProfile) {
      verifyPinAndUnlock(pendingProfile, cleaned);
    }
  };

  const handleVerifyProfilePin = (e) => {
    e.preventDefault();
    verifyPinAndUnlock(pendingProfile, loginPin);
  };

  const isMobilePinFocus = mode === 'select' && Boolean(pendingProfile);

  return (
    <div
      style={
        isMobilePinFocus && viewportBox.height
          ? {
              height: `${viewportBox.height}px`,
              top: `${viewportBox.offsetTop}px`,
              colorScheme: 'dark',
            }
          : { colorScheme: 'dark' }
      }
      className={`overflow-x-hidden bg-[#060708] px-3.5 text-[#F3F4F6] sm:px-4 ${
        mode === 'select' && !pendingProfile
          ? 'flex h-[100dvh] flex-col overflow-hidden py-3 sm:min-h-screen sm:h-auto sm:overflow-visible sm:py-6'
          : isMobilePinFocus
          ? 'fixed inset-x-0 top-0 z-50 flex touch-none items-center justify-center overflow-hidden overscroll-none p-4 sm:static sm:h-auto sm:min-h-screen sm:touch-auto sm:py-6'
          : 'min-h-screen py-3 sm:py-6'
      }`}
    >
      <style>{`
        :root { color-scheme: dark; }
        .pk-dark-scroll {
          color-scheme: dark;
          scrollbar-width: thin;
          scrollbar-color: #2B2F37 #0F1114;
        }
        .pk-dark-scroll::-webkit-scrollbar { width: 4px; height: 4px; }
        .pk-dark-scroll::-webkit-scrollbar-track { background: #0F1114; border-radius: 9999px; }
        .pk-dark-scroll::-webkit-scrollbar-thumb { background: #2B2F37; border-radius: 9999px; }
        @media (max-width: 639px) {
          .pk-mobile-nozoom-wrap { height: 36px; overflow: hidden; }
          .pk-mobile-nozoom-input {
            font-size: 16px !important;
            line-height: 20px !important;
            width: 123.08% !important;
            transform: scale(0.8125);
            transform-origin: left top;
            padding-top: 10px !important;
            padding-bottom: 10px !important;
          }
          .pk-mobile-pin-input {
            font-size: 16px !important;
            line-height: 20px !important;
            width: 133.33% !important;
            transform: scale(0.75);
            transform-origin: left top;
            padding-top: 12px !important;
            padding-bottom: 12px !important;
          }
        }
      `}</style>
      <div
        className={`mx-auto flex w-full max-w-md flex-col overflow-x-hidden ${
          mode === 'select' && !pendingProfile
            ? 'min-h-0 flex-1 space-y-2.5 sm:flex-initial sm:space-y-4'
            : 'space-y-2.5 sm:space-y-4'
        }`}
      >
        <div
          className={`shrink-0 rounded-2xl border border-[#22252B] bg-[#121417] px-4 py-3.5 text-center sm:rounded-3xl sm:px-6 sm:py-6 ${
            mode === 'select' && pendingProfile ? 'hidden sm:block' : ''
          }`}
        >
          <div className="flex flex-col items-center">
            <PingkongFullLogo className="w-32 max-w-full sm:w-36" customSrc={customLogoUrl} />

            <h1
              style={{
                fontFamily: "'Avenir Next', 'Montserrat', 'Trebuchet MS', 'Segoe UI', sans-serif",
              }}
              className="mt-1.5 text-center text-2xl font-black tracking-[0.22em] text-[#F4ECC2] uppercase sm:mt-3 sm:text-4xl"
            >
              LEAGUE
            </h1>

            <div className="mt-0.5 text-center text-[11px] font-medium tracking-[0.18em] text-[#9CA3AF] sm:mt-1 sm:text-xs">
              by <span className="font-semibold text-[#C8B99A]">pingkong</span>
            </div>

            <button
              type="button"
              onClick={onOpenPlatformInfo}
              className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-[#2B2F37] bg-[#15171B] px-3 py-1 text-[10px] font-bold text-[#F4ECC2] transition hover:border-[#DE754B] hover:text-[#DE754B] sm:mt-3.5 sm:px-3.5 sm:py-1.5 sm:text-[11px]"
            >
              <span className="flex h-3.5 w-3.5 items-center justify-center rounded-full bg-[#DE754B] text-[9px] font-black text-[#060708] sm:h-4 sm:w-4 sm:text-[10px]">
                i
              </span>
              <span>So funktioniert die Liga</span>
            </button>
          </div>
        </div>

        <div
          className={`grid shrink-0 grid-cols-2 gap-1.5 rounded-2xl border border-[#24272E] bg-[#14161A] p-1 sm:p-1.5 ${
            mode === 'select' && pendingProfile ? 'hidden sm:grid' : ''
          }`}
        >
          <button
            type="button"
            onClick={() => {
              setMode('select');
              setPendingProfile(null);
            }}
            className={`rounded-xl py-2 text-xs font-black transition sm:py-2.5 ${
              mode === 'select'
                ? 'bg-[#6FB3A2] text-[#060708]'
                : 'text-[#9CA3AF] hover:text-[#F4ECC2]'
            }`}
          >
            Profil auswählen ({players.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setPendingProfile(null);
            }}
            className={`rounded-xl py-2 text-xs font-black transition sm:py-2.5 ${
              mode === 'register'
                ? 'bg-[#6FB3A2] text-[#060708]'
                : 'text-[#9CA3AF] hover:text-[#F4ECC2]'
            }`}
          >
            + Neu registrieren
          </button>
        </div>

        {mode === 'select' && (
          <div
            className={`flex flex-col gap-2.5 rounded-2xl border border-[#24272E] bg-[#14161A] p-3 sm:flex-initial sm:gap-3 sm:p-4 ${
              pendingProfile ? '' : 'min-h-0 flex-1'
            }`}
          >
            {pendingProfile ? (
              <form onSubmit={handleVerifyProfilePin} className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <PlayerAvatar
                      player={pendingProfile}
                      sizeClass="h-10 w-10 text-xs"
                      isConnectAccent={pendingProfile.connectOnly}
                    />
                    <div>
                      <div className="text-xs font-black text-[#F3F4F6]">
                        {pendingProfile.nickname}
                      </div>
                      <div className="text-[10px] text-[#8E95A2]">
                        {pendingProfile.firstName} {pendingProfile.lastName}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setPendingProfile(null);
                      setLoginPin('');
                      setLoginPinError('');
                    }}
                    className="rounded-lg bg-[#0F1114] px-2.5 py-1 text-[11px] font-bold text-[#9CA3AF]"
                  >
                    ← Zurück
                  </button>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-[#8E95A2]">
                    4-stelligen Profil-PIN eingeben *
                  </label>
                  <input
                    ref={pinInputRef}
                    type="password"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    maxLength={4}
                    autoFocus
                    required
                    value={loginPin}
                    onFocus={() => {
                      requestAnimationFrame(() => window.scrollTo(0, 0));
                      setTimeout(() => window.scrollTo(0, 0), 250);
                    }}
                    onChange={(e) => handlePinInputChange(e.target.value)}
                    placeholder="••••"
                    className="w-full rounded-xl border border-[#2B2F37] bg-[#0F1114] px-3 py-2.5 text-center text-base font-black tracking-[0.4em] text-[#F4ECC2] focus:border-[#6FB3A2] focus:outline-none"
                  />
                </div>

                {loginPinError && (
                  <div className="rounded-xl border border-rose-500/40 bg-rose-950/30 px-3 py-2 text-[11px] font-bold text-rose-300">
                    {loginPinError}
                  </div>
                )}
              </form>
            ) : (
              <>
                <div className="pk-mobile-nozoom-wrap w-full shrink-0 overflow-hidden">
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Profil suchen nach Name oder Spielername..."
                    className="pk-mobile-nozoom-input w-full rounded-xl border border-[#2B2F37] bg-[#0F1114] px-3 py-2 text-xs text-[#F3F4F6] placeholder:text-[#6B7280] focus:border-[#6FB3A2] focus:outline-none"
                  />
                </div>

                <div className="pk-dark-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain pr-0.5 sm:max-h-[420px] sm:flex-initial">
                  {filteredPlayers.length === 0 ? (
                    <div className="rounded-xl border border-[#22252B] bg-[#0F1114] p-3 text-center text-xs text-[#8E95A2]">
                      Kein Profil gefunden.{' '}
                      <button
                        type="button"
                        onClick={() => setMode('register')}
                        className="font-bold text-[#6FB3A2] underline"
                      >
                        Jetzt neu registrieren
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-1.5 sm:gap-2">
                      {filteredPlayers.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            setPendingProfile(p);
                            setLoginPin('');
                            setLoginPinError('');
                            requestAnimationFrame(() => {
                              pinInputRef.current?.focus({ preventScroll: true });
                            });
                          }}
                          className="flex flex-col justify-between rounded-xl border border-[#24272E] bg-[#0F1114] p-2 text-left transition hover:border-[#DE754B] hover:bg-[#1E1410] sm:p-2.5"
                        >
                          <div className="flex items-center gap-2">
                            <PlayerAvatar
                              player={p}
                              sizeClass="h-8 w-8 text-[11px]"
                              isConnectAccent={p.connectOnly}
                            />
                            <div className="min-w-0 flex-1">
                              <div className="truncate text-xs font-extrabold text-[#F3F4F6]">
                                {p.nickname}
                              </div>
                              <div className="truncate text-[10px] text-[#8E95A2]">
                                ({p.firstName} {p.lastName})
                              </div>
                            </div>
                          </div>

                          <div className="mt-2 flex items-center justify-between gap-1">
                            {p.connectOnly ? (
                              <span className="truncate rounded bg-[#202329] px-1.5 py-0.5 text-[9px] font-bold text-[#9CA3AF]">
                                Nicht in der Liga
                              </span>
                            ) : (
                              <span className="truncate rounded bg-[#2C1912] px-1.5 py-0.5 text-[9px] font-bold text-[#F4ECC2] ring-1 ring-[#DE754B]/45">
                                LEAGUE
                              </span>
                            )}
                            <span className="shrink-0 text-[10px] font-black text-[#DE754B]">
                              →
                            </span>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        )}

        {mode === 'register' && (
          <form
            onSubmit={handleRegisterSubmit}
            className="w-full max-w-full space-y-3 overflow-x-hidden rounded-2xl border border-[#24272E] bg-[#14161A] p-4"
          >
            <div className="space-y-2 rounded-2xl border border-[#2B2F37] bg-[#0F1114] p-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-black uppercase tracking-wider text-[#F4ECC2]">
                  1. Liga-Einstieg *
                </span>
              </div>

              {!connectOnly && (
                <div className="space-y-2 pt-1.5">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-[#F4ECC2]">
                    Wann möchtest du in die Liga einsteigen?
                  </label>
                  <div className="grid grid-cols-1 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setLeagueJoinTiming('next')}
                      className={`flex items-center justify-between rounded-xl border px-3 py-2 text-left text-[11px] font-bold transition ${
                        leagueJoinTiming === 'next'
                          ? 'border-[#DE754B] bg-[#291711] text-[#F4ECC2]'
                          : 'border-[#24272E] bg-[#14161A] text-[#9CA3AF]'
                      }`}
                    >
                      <span>Ich starte die Liga auf den nächsten Monat</span>
                      <span className="font-black text-[#DE754B]">
                        {leagueJoinTiming === 'next' ? '✓' : '○'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setLeagueJoinTiming('current')}
                      className={`flex items-center justify-between rounded-xl border px-3 py-2 text-left text-[11px] font-bold transition ${
                        leagueJoinTiming === 'current'
                          ? 'border-[#DE754B] bg-[#291711] text-[#F4ECC2]'
                          : 'border-[#24272E] bg-[#14161A] text-[#9CA3AF]'
                      }`}
                    >
                      <span>Wenn möglich im laufenden Monat einspringen</span>
                      <span className="font-black text-[#DE754B]">
                        {leagueJoinTiming === 'current' ? '✓' : '○'}
                      </span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className="text-[11px] font-black uppercase tracking-wider text-[#A8D0B1]">
                2. Profil-Pflichtfelder (*)
              </span>
              <span className="text-[10px] text-[#8E95A2]">Inkl. eigenem 4-stelligen PIN</span>
            </div>

            <div className="flex items-center gap-3 rounded-xl border border-[#24272E] bg-[#0F1114] p-2.5">
              <PlayerAvatar
                player={{ firstName, lastName, nickname, avatarUrl }}
                sizeClass="h-12 w-12 text-sm"
                isConnectAccent={connectOnly}
              />
              <div>
                <label className="inline-block cursor-pointer rounded-lg bg-[#6FB3A2] px-2.5 py-1 text-[11px] font-black text-[#060708]">
                  {avatarUrl ? 'Profilfoto ändern *' : 'Profilfoto wählen *'}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    className="hidden"
                  />
                </label>
                <div className="mt-1 text-[10px] text-[#8E95A2]">
                  {avatarUrl
                    ? 'Profilfoto hinterlegt ✓'
                    : 'Pflichtfeld – zum Erkennen in der Halle'}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                required
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                placeholder="Vorname *"
                className="w-full min-w-0 rounded-xl border border-[#2E323B] bg-[#131417] px-3 py-2 text-base sm:text-xs text-[#F3F4F6]"
              />
              <input
                type="text"
                required
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                placeholder="Nachname *"
                className="w-full min-w-0 rounded-xl border border-[#2E323B] bg-[#131417] px-3 py-2 text-base sm:text-xs text-[#F3F4F6]"
              />
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                required
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder="Nickname *"
                className="min-w-0 flex-1 rounded-xl border border-[#2B2F37] bg-[#0F1114] px-3 py-2 text-base sm:text-xs font-bold text-[#F3F4F6]"
              />
              <button
                type="button"
                onClick={() => setNickname(generateFunnyNickname(firstName, nickname))}
                className="inline-flex shrink-0 items-center justify-center gap-1 rounded-xl border border-[#DE754B]/40 bg-[#23140F] px-3 py-2 text-[11px] font-bold text-[#F4ECC2] transition hover:border-[#DE754B] hover:bg-[#2F1B14]"
              >
                <span>🎲</span>
                <span>Vorschlag</span>
              </button>
            </div>

            <WhatsAppPhoneField
              value={phone}
              onChange={setPhone}
              required
              placeholder="+41 79 123 45 67"
            />

            <div>
              <label className="mb-1 block text-[11px] font-semibold text-[#8E95A2]">
                Spielstärke / Klassierung *
              </label>
              <select
                required
                value={sttClass}
                onChange={(e) => setSttClass(e.target.value)}
                className="w-full min-w-0 rounded-xl border border-[#2B2F37] bg-[#0F1114] px-2.5 py-2 text-base sm:text-xs font-bold text-[#F3F4F6]"
              >
                {STT_LEVEL_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold text-[#8E95A2]">
                Spielstil *
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {PLAYSTYLE_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setPlaystyle(opt.value)}
                    className={`rounded-xl py-2 text-[11px] font-black transition ${
                      playstyle === opt.value
                        ? 'bg-[#6FB3A2] text-[#060708]'
                        : 'border border-[#2B2F37] bg-[#0F1114] text-[#9CA3AF] hover:text-[#F4ECC2]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold text-[#8E95A2]">
                Sprache *
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {LANGUAGE_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setLanguage(opt.value)}
                    className={`rounded-xl py-2 text-[11px] font-black transition ${
                      language === opt.value
                        ? 'bg-[#6FB3A2] text-[#060708]'
                        : 'border border-[#2B2F37] bg-[#0F1114] text-[#9CA3AF] hover:text-[#F4ECC2]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="text-[11px] font-semibold text-[#8E95A2]">
                  Typische Hallentage &amp; Tageszeit (min. 1 Tag) *
                </label>
                <span className="text-[10px] text-[#6B7280]">Keine Vorauswahl</span>
              </div>
              <HallSchedulePicker schedule={hallSchedule} onChange={setHallSchedule} />
            </div>

            <div className="rounded-xl border border-[#DE754B]/40 bg-[#0F1114] p-2.5">
              <label className="mb-1.5 block text-[11px] font-bold text-[#F4ECC2]">
                Eigenen 4-stelligen Profil-PIN festlegen *
              </label>
              <div className="grid grid-cols-2 gap-2">
                <div className="pk-mobile-nozoom-wrap w-full overflow-hidden rounded-xl border border-[#2B2F37] bg-[#14161A]">
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    required
                    value={pin}
                    onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    placeholder="PIN (4 Ziffern) *"
                    className="pk-mobile-pin-input w-full bg-transparent px-2.5 py-2 text-center text-xs font-black tracking-[0.2em] placeholder:font-semibold placeholder:tracking-normal text-[#F4ECC2] focus:outline-none"
                  />
                </div>
                <div className="pk-mobile-nozoom-wrap w-full overflow-hidden rounded-xl border border-[#2B2F37] bg-[#14161A]">
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    required
                    value={pinConfirm}
                    onChange={(e) =>
                      setPinConfirm(e.target.value.replace(/\D/g, '').slice(0, 4))
                    }
                    placeholder="PIN bestätigen *"
                    className="pk-mobile-pin-input w-full bg-transparent px-2.5 py-2 text-center text-xs font-black tracking-[0.2em] placeholder:font-semibold placeholder:tracking-normal text-[#F4ECC2] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {formError && (
              <div className="rounded-xl border border-rose-500/40 bg-rose-950/30 px-3 py-2 text-[11px] font-bold text-rose-300">
                {formError}
              </div>
            )}

            <button
              type="submit"
              className="w-full rounded-xl bg-[#6FB3A2] py-3 text-xs font-black text-[#060708] transition hover:bg-[#82C1B1]"
            >
              Registrieren →
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
