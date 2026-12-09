import { useEffect, useState } from 'react';
import { disputeResult, submitResult } from '../backend/actions';
import { matchState } from '../backend/matchState';
import { monthPhase } from '../rules/deadlines';
import { requiredGames } from '../rules/ranking';
import { backendConfig } from '../backend/config';
import { PingkongLogo } from '../components/Logo';
import { PlayerCard } from './PlayerCard';
import { RulesModal } from './RulesModal';
import { LeagueMatchesTab } from '../features/league/LeagueMatchesTab';
import { LeagueStandingsTab } from '../features/league/LeagueStandingsTab';
import { RecordLeagueMatchModal } from '../features/league/RecordLeagueMatchModal';
import { getDaysRemainingInMonth } from '../lib/dates';
import { AdminTab } from './AdminTab';
import { MonthTab } from './MonthTab';
import { ProfileModal } from './ProfileModal';
import { TestBanner, TestPlayerSwitcher } from './TestPlayerSwitcher';
import { Card, Notice } from './ui';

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

/** Ab dem 20.: Planung für den Folgemonat, Warnung bei fehlenden Pflichtspielen. */
function PlanningBanner({ activeSeason, season, me }) {
  if (!activeSeason) return null;
  const phase = monthPhase(new Date(), activeSeason.deadlines);
  if (phase === 'open') return null;
  const [year, month] = activeSeason.month.split('-').map(Number);
  const nextLabel = new Intl.DateTimeFormat('de-CH', { month: 'long' }).format(new Date(year, month, 1));
  const myLeague =
    season?.id === activeSeason.id ? season.leagues.find((l) => l.playerIds.includes(me.id)) : null;
  const myGames = myLeague
    ? season.matches.filter(
        (m) => m.score1 !== null && (m.player1Id === me.id || m.player2Id === me.id)
      ).length
    : 0;
  const required = myLeague ? requiredGames(myLeague.playerIds.length) : 0;
  return (
    <Notice>
      <strong>Planung für {nextLabel} läuft.</strong>{' '}
      {phase === 'planning'
        ? 'An- und Abmelden geht bis zum vorletzten Tag um 20:00.'
        : 'Der Kader für den nächsten Monat steht fest.'}
      {myLeague && myGames < required && me.status === 'active' && (
        <span className="mt-1 block text-amber-300">
          Du hast erst {myGames} von {required} Pflichtspielen. Wer die Pflichtspiele nicht erreicht,
          wird für {nextLabel} gesperrt.
        </span>
      )}
    </Notice>
  );
}

/** Name des kommenden Monats, z. B. „Januar“ (läuft gerade Dezember). */
export function nextMonthName(activeSeason, now = new Date()) {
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
        Zu wenige Anmeldungen: Diesen Monat gibt es keine Liga. Sie startet, sobald mindestens 3
        Mitglieder für einen Monat angemeldet sind.
      </p>
    </Card>
  );
}

/**
 * „Meine Spiele“ für alle, die im laufenden Monat keiner Liga zugeteilt sind (#9):
 * neue Spieler sehen eine Begrüssung statt einer leeren Seite.
 */
export function notInLeagueText(me, monthLabel) {
  if (me.status === 'active') {
    return {
      title: `Willkommen bei der PINGKONG League, ${me.nickname}!`,
      lines: [
        `Du bist für den ${monthLabel} angemeldet. Sobald der Monat startet, findest du hier deine Partien.`,
        `Falls du im ${monthLabel} keine Zeit hast, kannst du dich selbst pausieren.`,
      ],
    };
  }
  if (me.status === 'excluded') return null;
  return {
    title: `Hoi ${me.nickname}`,
    lines: [
      me.status === 'blocked'
        ? 'Du bist diesen Monat gesperrt, weil du im Vormonat deine Pflichtspiele nicht erreicht hast.'
        : 'Du pausierst diesen Monat.',
      `Für den ${monthLabel} kannst du dich im Monats-Tab selbst anmelden.`,
    ],
  };
}

function NotInLeague({ me, monthLabel, onOpenMonth }) {
  const text = notInLeagueText(me, monthLabel);
  if (!text) return null;
  return (
    <Card className="space-y-2">
      <div className="text-xs font-black tracking-wide text-[#DE754B] uppercase">{text.title}</div>
      {text.lines.map((line) => (
        <p key={line} className="text-sm text-[#E5E7EB]">
          {line}
        </p>
      ))}
      <button
        type="button"
        onClick={onOpenMonth}
        className="rounded-lg bg-[#DE754B] px-3 py-2 text-xs font-black text-[#060708] transition hover:bg-[#E78760]"
      >
        Zum {monthLabel} →
      </button>
    </Card>
  );
}

function NoSeason({ me }) {
  return (
    <Card className="space-y-2">
      <div className="text-xs font-black tracking-wide text-[#DE754B] uppercase">Willkommen, {me.nickname}!</div>
      <p className="text-sm text-[#E5E7EB]">
        Die Liga hat noch nicht begonnen. Sobald der erste Monat startet, findest du hier deine Gegner,
        den Spielplan und die Tabelle.
      </p>
    </Card>
  );
}

export function MainScreen({ data }) {
  const { me, players, playersById, season, activeSeason, seasons, selectSeason, reload } = data;
  const [tab, setTab] = useState('matches');
  const [recording, setRecording] = useState(null);
  const [memberId, setMemberId] = useState(null);
  const [showProfile, setShowProfile] = useState(false);
  const [showInfo, setShowInfo] = useState(false);
  const [showSwitcher, setShowSwitcher] = useState(false);
  const [toast, setToast] = useState({ tone: '', text: '' });

  useEffect(() => {
    if (!toast.text) return undefined;
    const t = setTimeout(() => setToast({ tone: '', text: '' }), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  const isAdmin = me.role === 'admin';
  const daysRemaining = getDaysRemainingInMonth();
  const tabs = [
    { id: 'matches', label: 'Meine Spiele' },
    { id: 'standings', label: 'Tabelle' },
    { id: 'month', label: nextMonthName(activeSeason) },
    ...(isAdmin ? [{ id: 'admin', label: 'Admin' }] : []),
  ];

  const describeMatch = (m) => matchState(m, { me, season });

  const openRecord = (m) => {
    if (describeMatch(m).canRecord) setRecording(m);
    else setToast({ tone: 'error', text: 'Diese Partie kannst du gerade nicht eintragen oder ändern' });
  };

  const dispute = async (m) => {
    if (!window.confirm('Resultat anfechten? Ein Admin entscheidet dann über das Resultat.')) return;
    try {
      await disputeResult(m.id);
      setToast({ tone: 'success', text: 'Resultat angefochten, ein Admin entscheidet' });
      reload();
    } catch (error) {
      setToast({ tone: 'error', text: error.message });
    }
  };

  const saveResult = async (matchId, score1, score2) => {
    try {
      await submitResult(matchId, score1, score2);
      setRecording(null);
      setToast({ tone: 'success', text: 'Resultat gespeichert' });
      reload();
    } catch (error) {
      setToast({ tone: 'error', text: error.message });
    }
  };

  return (
    <div className="pb-16">
      {backendConfig.isDevProject && <TestBanner onSwitch={() => setShowSwitcher(true)} />}
      <header className="sticky top-0 z-30 border-b border-[#22252B] bg-[#060708]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-2 px-4 py-2.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <PingkongLogo className="h-9 w-9 shrink-0" />
            <div>
              <div className="text-sm font-black tracking-[0.14em] text-[#F4ECC2] uppercase">PINGKONG</div>
              <div className="text-[10px] font-bold tracking-[0.12em] whitespace-nowrap text-[#DE754B] uppercase">
                LEAGUE{activeSeason ? ` · ${activeSeason.label}` : ''}
              </div>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => setShowInfo(true)}
            title="So funktioniert die Liga"
            aria-label="So funktioniert die Liga"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-[#14161A] text-sm font-black text-[#DE754B] ring-1 ring-[#DE754B]/50 hover:bg-[#291711]"
          >
            i
          </button>
          <button
            type="button"
            onClick={() => setShowProfile(true)}
            title="Mein Profil"
            className="max-w-[9rem] truncate rounded-full bg-[#14161A] px-3 py-1.5 text-xs font-bold whitespace-nowrap text-[#F4ECC2] ring-1 ring-[#2B2F37] hover:ring-[#DE754B]"
          >
            {me.nickname}
          </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-2xl space-y-4 px-4 pt-4">
        {data.error && <Notice tone="error">Daten konnten nicht geladen werden: {data.error}</Notice>}
        <PlanningBanner activeSeason={activeSeason} season={season} me={me} />

        <div
          className={`grid gap-1 rounded-xl bg-[#14161A] p-1 ring-1 ring-[#DE754B]/25 ${
            tabs.length === 4 ? 'grid-cols-4' : 'grid-cols-3'
          }`}
        >
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`truncate rounded-lg px-1 py-2 text-[11px] font-bold transition sm:text-xs ${
                tab === t.id ? 'bg-[#DE754B] text-[#060708]' : 'text-[#8E95A2] hover:text-[#F4ECC2]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {(tab === 'matches' || tab === 'standings') && (
          <SeasonPicker seasons={seasons} season={season} onSelect={selectSeason} />
        )}
        {(tab === 'matches' || tab === 'standings') && season && season.status !== 'active' && (
          <Notice>Du siehst den abgeschlossenen Monat {season.label}. Resultate können nicht mehr geändert werden.</Notice>
        )}

        {(tab === 'matches' || tab === 'standings') && season && season.leagues.length === 0 && (
          <TooFewPlayers season={season} />
        )}

        {tab === 'matches' &&
          season &&
          activeSeason &&
          season.id === activeSeason.id &&
          !season.leagues.some((l) => l.playerIds.includes(me.id)) && (
            <NotInLeague
              me={me}
              monthLabel={nextMonthName(activeSeason)}
              onOpenMonth={() => setTab('month')}
            />
          )}

        {tab === 'matches' &&
          (season ? (
            season.leagues.length > 0 && <LeagueMatchesTab
              season={season}
              currentUser={me}
              playersById={playersById}
              isEndOfMonthReminderWindow={daysRemaining <= 3}
              daysRemaining={daysRemaining}
              onSelectMatchToRecord={openRecord}
              describeMatch={describeMatch}
              onDispute={dispute}
              compactPlayers
              onSelectMember={setMemberId}
            />
          ) : (
            <NoSeason me={me} />
          ))}

        {tab === 'standings' &&
          (season ? (
            season.leagues.length > 0 && <LeagueStandingsTab
              season={season}
              playersById={playersById}
              currentUser={me}
              onSelectMatchToRecord={openRecord}
              canRecordMatch={(m) => describeMatch(m).canRecord}
              onSelectMember={setMemberId}
              collapsibleMatches
            />
          ) : (
            <NoSeason me={me} />
          ))}

        {tab === 'month' && <MonthTab
            season={activeSeason}
            me={me}
            players={players}
            onChanged={reload}
            nextMonth={nextMonthName(activeSeason)}
            onSelectMember={setMemberId}
            activeMemberIds={data.activeMemberIds}
          />}

        {tab === 'admin' && isAdmin && (
          <AdminTab
            me={me}
            players={players}
            playersById={playersById}
            season={season}
            activeSeason={activeSeason}
            activeMemberIds={data.activeMemberIds}
            disputedMatches={data.disputedMatches}
            onSelectMember={setMemberId}
            onDecide={setRecording}
            onChanged={reload}
          />
        )}
      </main>

      <footer className="mx-auto mt-10 max-w-2xl border-t border-[#1D2026] px-4 pt-4">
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
      </footer>

      {toast.text && (
        <div className="fixed inset-x-0 bottom-4 z-50 flex justify-center px-4">
          <div className="max-w-md">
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
          onClose={() => setRecording(null)}
        />
      )}
      {memberId && playersById[memberId] && (
        <PlayerCard
          player={playersById[memberId]}
          me={me}
          playersById={playersById}
          seasons={seasons}
          activeSeasonId={activeSeason?.id || null}
          onClose={() => setMemberId(null)}
        />
      )}
      {showProfile && <ProfileModal me={me} onClose={() => setShowProfile(false)} onSaved={reload} />}
      {showInfo && <RulesModal onClose={() => setShowInfo(false)} />}
      {showSwitcher && backendConfig.isDevProject && (
        <TestPlayerSwitcher me={me} players={players} onClose={() => setShowSwitcher(false)} />
      )}
    </div>
  );
}
