import { useState } from 'react';
import { CloseButton } from '../components/CloseButton';
import { testSwitchTo } from '../backend/auth';
import { Notice } from './ui';

// NUR TESTVERSION: Spieler wechseln ohne PIN, damit man mit einem Gerät mehrere
// Mitglieder durchspielen kann. Erscheint nur mit der Entwicklungsdatenbank;
// die Serverfunktion verweigert es überall sonst.

const stripes = {
  backgroundImage: 'repeating-linear-gradient(135deg, rgba(251,191,36,0.16) 0 10px, rgba(251,191,36,0.06) 10px 20px)',
};

export function TestBanner({ onSwitch }) {
  return (
    <div style={stripes} className="border-b border-amber-400/40 px-4 py-1.5">
      <div className="mx-auto flex max-w-2xl items-center justify-between gap-2">
        <span className="text-[11px] font-bold text-amber-200">
          🧪 Testversion · Entwicklungsdatenbank, keine echten Club-Daten
        </span>
        <button
          type="button"
          onClick={onSwitch}
          className="shrink-0 rounded-md border border-dashed border-amber-300/70 bg-amber-400/15 px-2 py-1 text-[11px] font-black text-amber-200 hover:bg-amber-400/25"
        >
          Spieler wechseln
        </button>
      </div>
    </div>
  );
}

export function TestPlayerSwitcher({ me, players, onClose }) {
  const [query, setQuery] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');
  const visible = players.filter((p) => p.nickname.toLowerCase().includes(query.trim().toLowerCase()));

  const switchTo = async (player) => {
    setBusyId(player.id);
    setError('');
    try {
      await testSwitchTo(player.id);
      // Neue Sitzung: App lädt als anderes Mitglied
      onClose();
    } catch (e) {
      setError(e.message);
      setBusyId(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-3 sm:items-center">
      <div
        style={stripes}
        className="max-h-[85vh] w-full max-w-md space-y-3 overflow-y-auto rounded-2xl border-2 border-dashed border-amber-400/70 bg-[#181A1E] p-4"
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-sm font-black text-amber-200">🧪 Test-Funktion: Spieler wechseln</h2>
            <p className="mt-1 text-[11px] text-amber-100/80">
              Nur in der Testversion. Du wirst ohne PIN als ein anderes Mitglied angemeldet. In der Live-App gibt es
              diesen Knopf nicht.
            </p>
          </div>
          <CloseButton onClick={onClose} />
        </div>

        <input
          type="search"
          placeholder="Nickname suchen"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="w-full rounded-xl border border-[#2B2F37] bg-[#0C0D10] px-3 py-2 text-base text-[#F3F4F6] outline-none focus:border-amber-400"
        />

        {error && <Notice tone="error">{error}</Notice>}

        <ul className="divide-y divide-[#24272D] rounded-xl bg-[#0C0D10]/70">
          {visible.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                disabled={p.id === me.id || busyId !== null}
                onClick={() => switchTo(p)}
                className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left text-sm disabled:opacity-60"
              >
                <span className="truncate font-bold text-[#F3F4F6]">
                  {p.nickname}
                  {p.id === me.id && <span className="ml-2 text-[11px] font-normal text-amber-200">(du)</span>}
                </span>
                <span className="shrink-0 text-[11px] text-[#8E95A2]">
                  {busyId === p.id
                    ? 'Wechsle …'
                    : `${p.sttClass}${p.role === 'admin' ? ' · Admin' : ''}${p.status === 'paused' ? ' · pausiert' : p.status === 'blocked' ? ' · gesperrt' : ''}`}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
