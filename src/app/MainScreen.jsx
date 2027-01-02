import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { confirmResult, disputeResult, giveForfeit, revokeForfeit, submitResult } from '../backend/actions';
import { matchState } from '../backend/matchState';
import { requiredStatus } from '../backend/requiredStatus';
import { backendConfig } from '../backend/config';
import { useEarlierMatches } from '../backend/useEarlierMatches';
import { SupportButton } from '../components/SupportButton';
import { PlayerAvatar } from '../components/PlayerAvatar';
import { PlayerCard } from './PlayerCard';
import { OpenGames } from './OpenGames';
import { OwnResults } from './RecentResults';
import { FoundResults, ResultsTab, ResultsRow, newResults, newWinner, readSeen } from './ResultsTab';
import { RulesModal } from './RulesModal';
import { withoutLeague } from '../backend/peopleOrder';
import { PeopleSearch, usePeopleSearch } from './PeopleSearch';
import { SearchButton, SearchRow, SearchScroller } from './SearchField';
import { StandingsTab } from './StandingsTab';
import { RecordLeagueMatchModal } from '../features/league/RecordLeagueMatchModal';
import { AdminTab } from './AdminTab';
import { ConfirmDialog } from './ConfirmDialog';
import { ForfeitConfirm } from './ForfeitConfirm';
import { ResultConfirm } from './ResultConfirm';
import { useHoldUpdate } from './appUpdate';
import { HeaderBrand } from './HeaderBrand';
import { InstallHint } from './InstallHint';
import { NewLeague } from './NewLeague';
import { NewcomerBox } from './NewcomerBox';
import { useNewLeagueOnce } from './newLeagueDay';
import { newLeagueTier, signUpPhase } from '../backend/monthStart';
import { MonthTab, monthName } from './MonthTab';
import { NextMonthCard } from './MonthPreview';
import { nextMonthPreview } from '../backend/nextMonthPreview';
import { FIRST_MONTH } from '../backend/groupPreview';
import { NotificationHint } from './Notifications';
import { ProfileModal } from './ProfileModal';
import { TestBanner, TestPlayerSwitcher } from './TestPlayerSwitcher';
import { Card, Notice } from './ui';
import { tabFromUrl, useNotifications } from './useNotifications';
import { useVisualViewport } from './useVisualViewport';

/** Frühere Monate zum Auswählen: vorerst ausgeblendet, die App zeigt nur den laufenden Monat. */
const SHOW_SEASON_PICKER = false;

function SeasonPicker({ seasons, season, onSelect }) {
  if (seasons.length < 2) return null;
  return (
    <label className="flex items-center justify-between gap-2 text-xs text-[#8E95A2]">
      <span>Monat</span>
      <select
        value={season?.id || ''}
        onChange={(e) => onSelect(e.target.value)}
        className="rounded-lg border border-[#2B2F37] bg-[#0C0D10] px-2 py-1.5 text-xs text-[#F3F4F6]"
      >
        {seasons.map((s) => (
          <option key={s.id} value={s.id}>
            {s.label}
            {s.status === 'active' ? ' (läuft)' : ''}
          </option>
        ))}
      </select>
    </label>
  );
}

/**
 * Eigene offene Spiele im laufenden Monat, ab dem 20. bis zur Resultatsperre: { missing: fehlende Pflichtspiele, open }.
 * missing kann grösser sein als open, wenn man mehr als ein Forfait gegeben hat.
 * null, wenn alles gespielt ist (das zeigt der Titel in OpenGames) oder man im nächsten Monat ohnehin aussetzt.
 */
export function openGames({ me, activeSeason, phase }) {
  const status = requiredStatus(activeSeason, me.id);
  if (!status || me.status !== 'active' || phase === 'open' || phase === 'resultsLocked') return null;
  if (status.open.length === 0) return null;
  return { missing: status.missing, open: status.open.length };
}

/**
 * Reichen die offenen Spiele nach eigenen Forfaits nicht mehr für die Pflichtspiele, ist man im nächsten Monat gesperrt:
 * Name des Monats danach, sonst null. Nimmt man ein Forfait zurück, fällt das von selbst wieder weg.
 */
export function bannedUntil({ me, activeSeason, now = new Date() }) {
  const status = requiredStatus(activeSeason, me.id);
  // Nach der Resultatsperre lässt sich nichts mehr nachholen
  const playable = status && now < activeSeason.deadlines.resultLock ? status.open.length : 0;
  return status && status.missing > playable ? monthName(activeSeason.month, 2) : null;
}

/**
 * Name des kommenden Monats, z. B. „Januar“ (läuft gerade Dezember). Den ersten Monat legt ein Admin
 * am 1. von Hand an; bis dahin ist es noch der Startmonat und nicht schon der Folgemonat.
 */
export function nextMonthName(activeSeason, now = new Date()) {
  if (!activeSeason && now.getFullYear() === FIRST_MONTH.year && now.getMonth() + 1 === FIRST_MONTH.month) {
    return new Intl.DateTimeFormat('de-CH', { month: 'long' }).format(now);
  }
  const [year, month] = activeSeason
    ? activeSeason.month.split('-').map(Number)
    : [now.getFullYear(), now.getMonth() + 1];
  return new Intl.DateTimeFormat('de-CH', { month: 'long' }).format(new Date(year, month, 1));
}

function TooFewPlayers({ season }) {
  return (
    <Card className="space-y-2">
      <div className="text-xs font-black tracking-wide text-[#DE754B] uppercase">{season.label}</div>
      <p className="text-sm text-[#E5E7EB]">
        Zu wenige Anmeldungen: Diesen Monat gibt es keine Liga. Sie startet, sobald mindestens 3 Mitglieder für einen
        Monat angemeldet sind.
      </p>
    </Card>
  );
}

/** Vor dem ersten Monat: Begrüssung, je nach Tab mit dem, was dort später steht. */
export function beforeStartText(me, nextMonth, content = 'deine Spiele', frozen = false) {
  const start = `Im ${nextMonth} geht es los.`;
  const paused = me.status === 'paused' || me.status === 'blocked';
  let next = ` Dann findest du hier ${content}.`;
  if (content === 'deine Spiele' && me.status !== 'active') {
    const question = frozen
      ? ` Danach kannst du dich für den ${monthName(`${FIRST_MONTH.year}-${FIRST_MONTH.month}-01`, 1)} anmelden.`
      : ' Willst du mitspielen?';
    next = paused ? question : '';
  }
  return { title: `Willkommen, ${me.nickname}!`, text: start + next };
}

/**
 * „Meine Spiele“ für alle, die im laufenden Monat keiner Liga zugeteilt sind (#9) und im nächsten noch nicht mitspielen;
 * wer angemeldet ist, sieht die NewcomerBox.
 * season: laufender Monat, frozen: Anmeldeschluss vorbei (dann geht es erst für den übernächsten Monat weiter).
 */
export function notInLeagueText(me, { season, nextMonth, frozen = false }) {
  if (me.status === 'excluded') return null;
  const month = monthName(season.month);
  const hasLeagues = season.leagues.length > 0;
  const [year, m] = season.month.split('-').map(Number);
  const isNew = new Date(me.createdAt) >= new Date(year, m - 1, 1); // erst in diesem Monat registriert
  const running = hasLeagues ? `Der ${month} läuft schon.` : '';
  const signUp = (question) =>
    frozen ? `Ab dem 1. ${nextMonth} kannst du dich für den ${monthName(season.month, 2)} anmelden.` : question;
  const join = (...parts) => parts.filter(Boolean).join(' ');

  if (isNew) {
    return {
      title: `Willkommen, ${me.nickname}!`,
      text: join(running, signUp(`Willst du im ${nextMonth} mitspielen?`)),
    };
  }
  const reason =
    me.status === 'blocked'
      ? `Du bist im ${month} gesperrt, weil du im ${monthName(season.month, -1)} deine Pflichtspiele nicht erreicht hast.`
      : `Du setzt im ${month} aus.`;
  return { title: `Hoi ${me.nickname}`, text: join(reason, signUp(`Willst du im ${nextMonth} wieder mitspielen?`)) };
}

const isInLeague = (season, meId) => season.leagues.some((l) => l.playerIds.includes(meId));

/** Angemeldet, aber im laufenden Monat in keiner Liga: Es geht erst im nächsten los (siehe NewcomerBox). */
export const isWaiting = ({ me, season, activeSeason }) =>
  Boolean(season) && season.id === activeSeason?.id && me.status === 'active' && !isInLeague(season, me.id);

/** Text oben in „Meine Spiele“: Begrüssung; null, wenn man in einer Liga ist. */
function greetingFor({ me, season, activeSeason, nextMonth, phase }) {
  const frozen = phase === 'rosterFrozen' || phase === 'resultsLocked';
  if (!season) return beforeStartText(me, nextMonth, undefined, frozen);
  if (season.id !== activeSeason?.id) return null;
  if (isInLeague(season, me.id) || me.status === 'active') return null;
  return notInLeagueText(me, { season, nextMonth, frozen });
}

/** „45 Leute in 11 Ligen“, vor dem ersten Monat „45 Leute dabei“ (alle Angemeldeten). */
export function peopleText(season, players) {
  const count = season
    ? season.leagues.reduce((sum, l) => sum + l.playerIds.length, 0)
    : players.filter((p) => p.status === 'active').length;
  const people = count === 1 ? '1 Person' : `${count} Leute`;
  if (!season) return `${people} dabei`;
  return `${people} in ${season.leagues.length === 1 ? '1 Liga' : `${season.leagues.length} Ligen`}`;
}

/** Zuoberst im Tab „Ligen“: der Monat, vor dem ersten auch, wie viele mitspielen. */
function MonthTitle({ month, people }) {
  return (
    <div className="flex items-baseline gap-3 px-0.5 pt-1.5 max-[359px]:gap-2">
      <h2 className="mr-auto text-[26px] leading-8 font-black text-[#F4ECC2] max-[359px]:text-2xl">{month}</h2>
      {people && <span className="shrink-0 text-[13px] text-[#8E95A2]">{people}</span>}
    </div>
  );
}

/** Tab „Ligen“ vor dem ersten Monat. */
function NoSeason({ me, nextMonth }) {
  const { title, text } = beforeStartText(me, nextMonth, 'alle Ligen');
  return (
    <Card className="space-y-2">
      <div className="text-sm font-black tracking-wide text-[#DE754B] uppercase">{title}</div>
      <p className="text-base text-[#E5E7EB]">{text}</p>
    </Card>
  );
}

// Testversion: ?animation=kopfball zeigt eine Header-Animation bei jedem Laden (Namen in headerShow.js)
const headerPreview = new URLSearchParams(globalThis.location?.search).get('animation');

export function MainScreen({ data }) {
  const { me, players, playersById, season, activeSeason, seasons, selectSeason, reload } = data;
  const [tab, setTab] = useState(() => tabFromUrl(window.location.search, me.role === 'admin') || 'matches');
  const notifications = useNotifications(me.id);
  const outside = season && season.id === activeSeason?.id ? withoutLeague(season, players) : [];
  const search = usePeopleSearch(season, playersById, outside);
  const [view, setView] = useState('table'); // im Tab „Ligen“: 'table' oder 'results'
  const earlier = useEarlierMatches(season, seasons, tab === 'standings');
  const content = useRef(null);
  // Jeder Tab beginnt oben. Wer schon gescrollt hat, behält das Menü an derselben Stelle.
  useLayoutEffect(() => {
    const menuTop = content.current.offsetTop;
    if (window.scrollY > menuTop) window.scrollTo(0, menuTop);
  }, [tab, view]);
  // Die offene Suche füllt genau den sichtbaren Bereich, nur ihr Inhalt scrollt. Danach geht es dort weiter, wo man war.
  const searching = search.isOpen && tab === 'standings' && view === 'table';
  const screen = useVisualViewport(searching);
  const searchBox = useRef(null);
  const before = useRef(null);
  const openSearch = () => {
    before.current = { tab, view, scrollY: window.scrollY };
    setTab('standings');
    setView('table');
    search.toggle();
  };
  const closeSearch = () => {
    setTab(before.current.tab);
    setView(before.current.view);
    search.close();
  };
  // Mit einem Tipp ins Menü verlässt man die Suche auch, dann beginnt der Tab oben
  useLayoutEffect(() => {
    if (!searching && before.current) {
      if (tab === before.current.tab && view === before.current.view) window.scrollTo(0, before.current.scrollY);
      before.current = null;
    }
  }, [searching, tab, view]);
  const searchToTop = () => {
    searchBox.current?.scrollTo(0, 0);
  };
  useLayoutEffect(searchToTop, [search.query, search.found?.id]);
  const newLeague = useNewLeagueOnce(me.id, season?.month, tab === 'matches');
  const [countdown, setCountdown] = useState(false); // Silvester-Feuerwerk über dem ganzen Bildschirm
  const [seen, setSeen] = useState(readSeen); // letzter Blick auf die Resultate
  const [recording, setRecordingState] = useState(null);
  const [saving, setSaving] = useState({ busy: false, error: '' });
  const openMatch = useRef(null); // Partie im offenen Resultatfenster
  // Rückfrage: { type: 'forfeit' | 'admin', match }
  const [asking, setAsking] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [memberId, setMemberId] = useState(null);
  const [showProfile, setShowProfile] = useState(false);
  const [showInfo, setShowInfo] = useState(false);
  const [showSwitcher, setShowSwitcher] = useState(false);
  const [toast, setToast] = useState({ tone: '', text: '' });

  // Offene Fenster nicht durch ein Update schliessen. Im Admin-Tab nie: Dort stehen
  // angefangene Änderungen und temporäre PINs, die nach dem Neuladen weg wären.
  useHoldUpdate(
    Boolean(
      recording || asking || memberId || showProfile || showInfo || showSwitcher || search.isOpen || tab === 'admin',
    ),
  );

  useEffect(() => {
    if (!toast.text) return undefined;
    const t = setTimeout(() => setToast({ tone: '', text: '' }), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  // Angetippte Benachrichtigung: Die Adresse wieder aufräumen, damit Neuladen nicht denselben Tab öffnet.
  // Ist die App schon offen, meldet sich stattdessen der Service Worker (public/sw.js).
  useEffect(() => {
    if (window.location.search.includes('tab=')) window.history.replaceState(null, '', window.location.pathname);
    const worker = navigator.serviceWorker;
    if (!worker) return undefined;
    const onMessage = ({ data: message }) => {
      if (message?.type !== 'open-tab') return;
      setTab(tabFromUrl(`?tab=${message.tab}`, me.role === 'admin') || 'matches');
      reload();
    };
    worker.addEventListener('message', onMessage);
    return () => worker.removeEventListener('message', onMessage);
  }, [me.role, reload]);

  const setRecording = (match) => {
    openMatch.current = match?.id ?? null;
    setSaving({ busy: false, error: '' });
    setRecordingState(match);
  };

  const isAdmin = me.role === 'admin';
  const nextMonth = nextMonthName(activeSeason);
  const newTier = season && newLeague.show ? newLeagueTier(season, me.id) : null;
  const phase = signUpPhase(activeSeason);
  const fresh = season ? newResults(season, me, seen) : [];
  const winner = newWinner(season, seen);
  const hasNews = fresh.length > 0 || winner !== null;
  const tabs = [
    { id: 'matches', label: 'Meine Spiele' },
    { id: 'standings', label: 'Ligen' },
    {
      id: 'month',
      label: nextMonth,
      count: players.filter((p) => p.status === 'active').length,
    },
    ...(isAdmin ? [{ id: 'admin', label: 'Admin' }] : []),
  ];

  const describeMatch = (m) => matchState(m, { me, season });

  const openRecord = (m) => {
    if (describeMatch(m).canRecord) setRecording(m);
    else setToast({ tone: 'error', text: 'Diese Partie kannst du gerade nicht eintragen oder ändern' });
  };

  const isMyMatch = (m) => m.player1Id === me.id || m.player2Id === me.id;
  const opponentName = (m) => playersById[m.player1Id === me.id ? m.player2Id : m.player1Id]?.nickname;
  const toConfirm = season ? season.matches.filter((m) => describeMatch(m).needsAnswer) : [];

  /** Führt eine Aktion zu einer Partie aus und lädt neu, auch nach einem Fehler: Dann ist der Stand oft veraltet. */
  const run = async (m, action, text) => {
    setBusyId(m.id);
    try {
      await action();
      setAsking(null);
      setToast({ tone: 'success', text });
    } catch (error) {
      setToast({ tone: 'error', text: error.message });
    }
    await reload();
    setBusyId(null);
  };

  const confirm = (m) => run(m, () => confirmResult(m), 'Danke, das Resultat ist fix');

  // „Stimmt nicht“: selbst eintragen, was stimmt. Das bisherige Resultat ist absichtlich nicht vorausgewählt.
  const reject = (m) => {
    if (describeMatch(m).rejectToAdmin) setAsking({ type: 'admin', match: m });
    else setRecording({ ...m, score1: null, score2: null });
  };

  const askForfeit = (m) => {
    setRecording(null);
    setAsking({ type: 'forfeit', match: m });
  };

  const saveResult = async (matchId, score1, score2, forfeitBy = null) => {
    setSaving({ busy: true, error: '' });
    // Wurde das Fenster inzwischen geschlossen, soll die Antwort kein anderes schliessen oder ändern
    const stillOpen = () => openMatch.current === matchId;
    const savedText = (saved) => {
      if (!isMyMatch(recording)) return 'Resultat gespeichert';
      // Dasselbe Resultat wie das Gegenüber eingetragen gilt als Bestätigung
      return saved.confirmed_at
        ? 'Danke, das Resultat ist fix'
        : `Gespeichert, jetzt bestätigt ${opponentName(recording)}`;
    };
    try {
      const saved = await (forfeitBy ? giveForfeit(matchId, forfeitBy) : submitResult(matchId, score1, score2));
      if (stillOpen()) setRecording(null);
      setToast({ tone: 'success', text: savedText(saved) });
    } catch (error) {
      const text = `Nicht gespeichert: ${error.message}`;
      if (stillOpen()) setSaving({ busy: false, error: text });
      else setToast({ tone: 'error', text });
    }
    reload();
  };

  const greeting = greetingFor({ me, season, activeSeason, nextMonth, phase });
  const running = season?.id === activeSeason?.id ? season : null;
  const games = openGames({ me, activeSeason: running, phase });
  // Zuerst die eigenen Spiele; nur wer ab dem 20. noch offene hat, sieht zuoberst Pflichtspiele und Frist
  const gamesFirst = Boolean(season) && season.id === activeSeason?.id && isInLeague(season, me.id) && !games;
  const waiting = isWaiting({ me, season, activeSeason });
  const monthPreview = nextMonthPreview(players, me);
  const nextMonthCard = waiting ? (
    <NewcomerBox
      me={me}
      // Wer nach dem Start dazukam, ist auch dann neu, wenn die früheren Ligen nicht geladen werden konnten
      isNew={data.newMemberIds.has(me.id) || new Date(me.createdAt) > season.createdAt}
      season={season}
      phase={phase}
      nextMonth={nextMonth}
      preview={monthPreview}
      onOpenMonth={() => setTab('month')}
      onSelectMember={setMemberId}
    />
  ) : (
    <NextMonthCard
      greeting={greeting}
      me={me}
      preview={monthPreview}
      phase={phase}
      nextMonth={nextMonth}
      games={games}
      resultLock={activeSeason?.deadlines.resultLock}
      bannedUntil={bannedUntil({ me, activeSeason: running })}
      onOpen={() => setTab('month')}
    />
  );

  const standings = season && season.leagues.length > 0 && (
    <>
      <StandingsTab
        key={season.id}
        season={season}
        playersById={playersById}
        me={me}
        isAdmin={isAdmin}
        canRecord={(m) => describeMatch(m).canRecord}
        onRecord={openRecord}
        onSelectMember={setMemberId}
        foundId={search.found?.id ?? null}
        people={peopleText(season, players)}
      />
      {search.foundInLeague && (
        <FoundResults
          season={season}
          earlier={earlier}
          found={search.foundInLeague}
          me={me}
          playersById={playersById}
          onSelectMember={setMemberId}
        />
      )}
    </>
  );

  return (
    <div
      className={searching ? 'fixed inset-x-0 top-0 flex h-dvh flex-col overflow-hidden bg-[#060708]' : 'pb-16'}
      style={screen ?? undefined}
    >
      {searching && <SearchRow value={search.query} onChange={search.type} onClose={closeSearch} />}
      {/* iOS 26 macht in der App vom Startbildschirm den oberen Rand unscharf, ausser dort liegt ein `sticky` oder `fixed`
          Element mit deckendem Hintergrund über die ganze Breite. Der negative Wert ist grösser als die Kopfzeile: Sie
          bleibt also nie hängen und scrollt wie gewohnt weg. Darum steht auch nichts darüber. */}
      <header className={searching ? 'hidden' : 'sticky -top-24 bg-[#060708]'}>
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-2 px-4 py-2.5">
          <HeaderBrand
            label={activeSeason ? activeSeason.label : `Ab ${nextMonth} ${FIRST_MONTH.year}`}
            month={activeSeason?.month || null}
            preview={backendConfig.isDevProject ? headerPreview : null}
            onCountdown={setCountdown}
          />
          {/* Nur das Foto; der Rand macht die Fläche zum Antippen 44 px gross, ohne etwas zu verschieben */}
          <button
            type="button"
            onClick={() => setShowProfile(true)}
            title="Mein Profil"
            aria-label={`Mein Profil, ${me.nickname}`}
            className="-m-0.5 shrink-0 rounded-full p-0.5 hover:ring-2 hover:ring-[#DE754B]"
          >
            <PlayerAvatar player={me} sizeClass="h-10 w-10 text-sm" />
          </button>
        </div>
      </header>
      {backendConfig.isDevProject && <TestBanner onSwitch={() => setShowSwitcher(true)} />}

      <main
        ref={content}
        className={`mx-auto max-w-2xl px-4 ${searching ? 'flex min-h-0 w-full flex-1 flex-col pt-1' : tab === 'matches' ? 'space-y-5 pt-4' : 'space-y-4 pt-4'}`}
      >
        {/* Bleibt beim Scrollen oben stehen, die Kopfzeile scrollt weg */}
        <div
          className={`sticky top-0 z-30 -mx-4 -mt-4 bg-[#060708] px-4 py-2 ${searching ? 'hidden' : tab === 'matches' ? 'mb-3' : 'mb-2'}`}
        >
          <div className="flex rounded-2xl bg-[#14161A] p-1 ring-1 ring-[#24272D]">
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  // Nochmals auf denselben Tab tippen führt ganz nach oben, auch zum Profil
                  if (t.id === tab) window.scrollTo({ top: 0, behavior: 'smooth' });
                  setTab(t.id);
                  search.close();
                  setView('table');
                }}
                className={`min-h-11 flex-auto rounded-xl px-1 text-[13px] font-bold tracking-[-0.01em] whitespace-nowrap transition ${
                  tabs.length > 3 ? 'max-[359px]:text-[11px]' : ''
                } ${tab === t.id ? 'bg-[#DE754B] text-[#060708]' : 'text-[#8E95A2] hover:text-[#F4ECC2]'}`}
              >
                {t.label}
                {t.count !== undefined && (
                  <span
                    className={`caps-pill -my-1 ml-1.5 rounded-full px-1.5 text-[0.8em] tracking-normal [--pill-beside:1.25em] [--pill-h:1.7em] ${
                      tabs.length > 3 ? 'max-[389px]:hidden' : 'max-[339px]:hidden'
                    } ${tab === t.id ? 'bg-[#060708]/15' : 'bg-[#8E95A2]/20'}`}
                  >
                    <span className="sr-only">, </span>
                    {t.count}
                    <span className="sr-only"> Leute</span>
                  </span>
                )}
              </button>
            ))}
            {season?.leagues.length > 0 && (
              <>
                <span aria-hidden="true" className="ml-1 w-px shrink-0 self-stretch my-2.5 bg-[#2B2F37]" />
                <SearchButton onClick={openSearch} />
              </>
            )}
          </div>
        </div>

        {data.error && (
          <Notice tone="error">
            {data.offline
              ? 'Keine Verbindung. Du siehst den letzten Stand.'
              : `Daten konnten nicht geladen werden: ${data.error}`}
          </Notice>
        )}

        {tab === 'matches' && hasNews && !waiting && (
          <ResultsRow
            results={fresh}
            winner={winner}
            season={season}
            playersById={playersById}
            onOpen={() => {
              setTab('standings');
              search.close();
              setView('results');
            }}
          />
        )}
        {tab === 'matches' && <InstallHint />}
        {tab === 'matches' && <NotificationHint notifications={notifications} onMessage={setToast} />}
        {tab === 'matches' && newTier && (
          <NewLeague
            tier={newTier}
            size={season.leagues.find((l) => l.tier === newTier).playerIds.length}
            month={monthName(season.month)}
            wait={countdown}
            onSeen={newLeague.onSeen}
          />
        )}
        {tab === 'matches' && !gamesFirst && nextMonthCard}

        {SHOW_SEASON_PICKER && (tab === 'matches' || tab === 'standings') && (
          <SeasonPicker seasons={seasons} season={season} onSelect={selectSeason} />
        )}
        {(tab === 'matches' || tab === 'standings') && season && season.status !== 'active' && (
          <Notice>
            Du siehst den abgeschlossenen Monat {season.label}. Resultate können nicht mehr geändert werden.
          </Notice>
        )}

        {(tab === 'matches' || tab === 'standings') && season && season.leagues.length === 0 && (
          <TooFewPlayers season={season} />
        )}

        {tab === 'matches' && season && isInLeague(season, me.id) && (
          <div className="space-y-5">
            <ResultConfirm
              matches={toConfirm}
              season={season}
              playersById={playersById}
              busyId={busyId}
              onConfirm={confirm}
              onReject={reject}
              onSelectMember={setMemberId}
            />
            <OpenGames
              season={season}
              me={me}
              playersById={playersById}
              describeMatch={describeMatch}
              canArrange={season.status === 'active' && phase !== 'resultsLocked'}
              // Ab dem 20. stehen sie in der Box oben; wer nächsten Monat ohnehin aussetzt, kann nicht gesperrt werden
              showRequired={!games && me.status === 'active'}
              showLeague={!newTier}
              onRecord={openRecord}
              onSelectMember={setMemberId}
            >
              <OwnResults
                season={season}
                me={me}
                playersById={playersById}
                describeMatch={describeMatch}
                onRecord={openRecord}
                onRevoke={(m) =>
                  run(m, () => revokeForfeit(m.id), 'Forfait zurückgenommen, das Spiel ist wieder offen')
                }
                onSelectMember={setMemberId}
              />
            </OpenGames>
          </div>
        )}
        {tab === 'matches' && gamesFirst && nextMonthCard}
        {searching && (
          <SearchScroller box={searchBox}>
            <PeopleSearch
              {...{ search, me, nextMonth }}
              onFilter={searchToTop}
              newMemberIds={data.newMemberIds}
              onSelectMember={setMemberId}
            />
            {search.foundInLeague && standings}
          </SearchScroller>
        )}
        {tab === 'standings' && view === 'table' && !searching && (!season || season.leagues.length > 0) && (
          <MonthTitle
            month={season ? monthName(season.month) : nextMonth}
            people={season ? null : peopleText(season, players)}
          />
        )}
        {tab === 'standings' && view === 'table' && !search.isOpen && season && season.leagues.length > 0 && (
          <ResultsRow
            results={fresh}
            winner={winner}
            season={season}
            playersById={playersById}
            onOpen={() => {
              setView('results');
              search.close();
            }}
          />
        )}
        {tab === 'standings' && view === 'results' && season && season.leagues.length > 0 && (
          <ResultsTab
            season={season}
            earlier={earlier}
            me={me}
            playersById={playersById}
            onSelectMember={setMemberId}
            onSeen={setSeen}
            onBack={() => setView('table')}
          />
        )}

        {tab === 'standings' && view === 'table' && !searching && standings}
        {tab === 'standings' && !season && <NoSeason me={me} nextMonth={nextMonth} />}

        {tab === 'month' && (
          <MonthTab
            season={activeSeason}
            me={me}
            players={players}
            onChanged={reload}
            nextMonth={nextMonth}
            onSelectMember={setMemberId}
            activeMemberIds={data.activeMemberIds}
            newMemberIds={data.newMemberIds}
          />
        )}

        {tab === 'admin' && isAdmin && (
          <AdminTab
            me={me}
            players={players}
            playersById={playersById}
            season={season}
            activeSeason={activeSeason}
            isFirstMonth={seasons.length === 1}
            activeMemberIds={data.activeMemberIds}
            newMemberIds={data.newMemberIds}
            activeLeagues={data.activeLeagues}
            disputedMatches={data.disputedMatches}
            onSelectMember={setMemberId}
            onDecide={setRecording}
            onChanged={reload}
          />
        )}
      </main>

      <footer
        className={`mx-auto mt-10 max-w-2xl flex-wrap items-center justify-between gap-2 border-t border-[#1D2026] px-4 pt-4 ${searching ? 'hidden' : 'flex'}`}
      >
        <button
          type="button"
          onClick={() => setShowInfo(true)}
          className="inline-flex items-center gap-2 rounded-full bg-[#14161A] px-3 py-1.5 text-xs font-bold text-[#F4ECC2] ring-1 ring-[#DE754B]/50 hover:bg-[#291711]"
        >
          <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#DE754B] text-[10px] font-black text-[#060708]">
            i
          </span>
          So funktioniert die Liga
        </button>
        <SupportButton />
      </footer>

      {toast.text && (
        <div className="fixed inset-x-0 bottom-4 z-50 flex justify-center px-4">
          {/* Deckender Grund, sonst scheint der Text dahinter durch */}
          <div className="max-w-md rounded-xl bg-[#181A1E] shadow-2xl">
            <Notice tone={toast.tone}>{toast.text}</Notice>
          </div>
        </div>
      )}

      {recording && (
        <RecordLeagueMatchModal
          match={recording}
          player1={playersById[recording.player1Id]}
          player2={playersById[recording.player2Id]}
          onSave={saveResult}
          requireChoice
          allowForfeit={isAdmin && !isMyMatch(recording)}
          onForfeit={describeMatch(recording).canForfeit ? () => askForfeit(recording) : undefined}
          busy={saving.busy}
          error={saving.error}
          onClose={() => setRecording(null)}
        />
      )}
      {asking?.type === 'forfeit' && (
        <ForfeitConfirm
          match={asking.match}
          me={me}
          season={season}
          playersById={playersById}
          busy={busyId === asking.match.id}
          onCancel={() => setAsking(null)}
          onConfirm={() => run(asking.match, () => giveForfeit(asking.match.id), 'Forfait eingetragen')}
        />
      )}
      {asking?.type === 'admin' && (
        <ConfirmDialog
          title="Ein Admin entscheidet"
          stayLabel="Nochmals ansehen"
          confirmLabel="Admin entscheiden lassen"
          busy={busyId === asking.match.id}
          onCancel={() => setAsking(null)}
          onConfirm={() =>
            run(asking.match, () => disputeResult(asking.match.id), 'Ein Admin schaut sich das Resultat an')
          }
        >
          <p>
            Ihr seid euch beim Resultat nicht einig. Bis zum Entscheid zählt {asking.match.score1}:{asking.match.score2}
            .
          </p>
        </ConfirmDialog>
      )}
      {showProfile && (
        <ProfileModal
          me={me}
          leagueName={data.activeLeagues.find((l) => l.playerIds.includes(me.id))?.name}
          notifications={notifications}
          onClose={() => setShowProfile(false)}
          onSaved={reload}
          onOpenCard={() => setMemberId(me.id)}
        />
      )}
      {/* Nach dem Profil, damit die eigene Karte darüber liegt */}
      {memberId && playersById[memberId] && (
        <PlayerCard
          key={memberId}
          player={playersById[memberId]}
          me={me}
          playersById={playersById}
          seasons={seasons}
          activeSeason={activeSeason}
          activeLeagues={data.activeLeagues}
          onClose={() => setMemberId(null)}
          onSelectPlayer={setMemberId}
        />
      )}
      {showInfo && <RulesModal onClose={() => setShowInfo(false)} />}
      {showSwitcher && backendConfig.isDevProject && (
        <TestPlayerSwitcher me={me} players={players} onClose={() => setShowSwitcher(false)} />
      )}
    </div>
  );
}
