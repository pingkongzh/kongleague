import { useState, useMemo } from 'react';
import { PlayerAvatar } from '../../components/PlayerAvatar';
import { STT_LEVEL_OPTIONS } from '../../lib/constants';
import { normalizeWhatsAppPhone } from '../../lib/phone';

export function AdminPanelTab({
  adminTab,
  setAdminTab,
  players,
  playersById,
  currentUser,
  activeSeason,
  viewedSeason,
  adminPinCode,
  onChangeAdminPin,
  onLockAdmin,
  onOpenAddMember,
  onBulkImportMembers,
  onUpdatePlayer,
  onDeletePlayer,
  onAssignPlayerLeague,
  onCreateLeague,
  onAdvanceMonth,
  onSelectMatchToRecord,
  onResetLeagueMatch,
}) {
  const [memberSearch, setMemberSearch] = useState('');
  const [editingPlayerId, setEditingPlayerId] = useState(null);
  const [editPinValue, setEditPinValue] = useState('');
  const [editSttValue, setEditSttValue] = useState('Hobby');
  const [newLeagueName, setNewLeagueName] = useState('');
  const [newAdminPin, setNewAdminPin] = useState('');
  const [showBulkImport, setShowBulkImport] = useState(false);
  const [bulkText, setBulkText] = useState('');
  const [bulkDefaultPin, setBulkDefaultPin] = useState('1234');
  const [bulkMarkNew, setBulkMarkNew] = useState(false);

  const parseBulkLines = (rawText) => {
    const lines = rawText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    const parsed = [];
    lines.forEach((line, idx) => {
      const sep = line.includes(';') ? ';' : line.includes('\t') ? '\t' : ',';
      const cols = line.split(sep).map((c) => c.trim().replace(/^"|"$/g, ''));
      if (cols.length === 0 || !cols[0]) return;
      if (idx === 0 && /^(vorname|first|name|nachname)/i.test(cols[0])) return;

      const firstName = cols[0] || '';
      const lastName = cols[1] || '';
      const nickname =
        cols[2] ||
        (lastName ? `${firstName}${lastName[0]}` : firstName) ||
        `Spieler${idx + 1}`;
      const phone = normalizeWhatsAppPhone(cols[3] || '');
      const rawStt = cols[4] || 'Hobby';
      const matchedStt =
        STT_LEVEL_OPTIONS.find(
          (opt) =>
            opt.value.toLowerCase() === rawStt.toLowerCase() ||
            opt.label.toLowerCase().includes(rawStt.toLowerCase())
        )?.value || 'Hobby';
      const pinCandidate = (cols[5] || '').replace(/\D/g, '');
      const pin =
        pinCandidate.length === 4
          ? pinCandidate
          : /^\d{4}$/.test(bulkDefaultPin)
          ? bulkDefaultPin
          : '1234';

      parsed.push({
        id: `p-imp-${Date.now()}-${idx}`,
        firstName,
        lastName,
        nickname,
        pin,
        avatarUrl: '',
        phone,
        sttClass: matchedStt,
        language: 'Deutsch',
        connectOnly: true,
        isNewMember: bulkMarkNew,
        joinedLabel: '2026',
        typicalHallDays: ['Mi'],
      });
    });
    return parsed;
  };

  const handleBulkCsvFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setBulkText(reader.result);
      }
    };
    reader.readAsText(file, 'UTF-8');
  };

  const filteredMembers = useMemo(() => {
    const q = memberSearch.trim().toLowerCase();
    if (!q) return players;
    return players.filter((p) =>
      `${p.nickname} ${p.firstName} ${p.lastName} ${p.sttClass || ''}`
        .toLowerCase()
        .includes(q)
    );
  }, [players, memberSearch]);

  const sortedLeagues = [...activeSeason.leagues].sort((a, b) => a.tier - b.tier);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2 rounded-2xl border border-[#C8A26E]/40 bg-[#1B1813] p-3.5">
        <div>
          <div className="text-[10px] font-black uppercase tracking-widest text-[#C8A26E]">
            🛡️ Club-Administration
          </div>
          <h2 className="text-sm font-black text-[#F3F4F6]">
            Mitglieder, Ligen &amp; Resultate verwalten
          </h2>
        </div>

        <button
          type="button"
          onClick={onLockAdmin}
          className="rounded-xl border border-[#2E323B] bg-[#131417] px-3 py-1.5 text-[11px] font-bold text-[#9CA3AF] hover:text-[#F3F4F6]"
        >
          🔒 Sperren
        </button>
      </div>

      <div className="grid grid-cols-4 gap-1.5 rounded-xl bg-[#181A1E] p-1 ring-1 ring-[#24272D]">
        {[
          { id: 'members', label: `Mitglieder (${players.length})` },
          { id: 'leagues', label: `Ligen (${sortedLeagues.length})` },
          { id: 'results', label: 'Resultate' },
          { id: 'moderation', label: 'Admin-PIN' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setAdminTab(t.id)}
            className={`rounded-lg py-2 text-[11px] font-bold transition ${
              adminTab === t.id
                ? 'bg-[#6FB3A2] text-[#060708]'
                : 'text-[#8E95A2] hover:text-[#F3F4F6]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {adminTab === 'members' && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={memberSearch}
              onChange={(e) => setMemberSearch(e.target.value)}
              placeholder="Mitglied suchen..."
              className="flex-1 rounded-xl border border-[#2E323B] bg-[#181A1E] px-3 py-2 text-xs text-[#F3F4F6]"
            />
            <button
              type="button"
              onClick={() => setShowBulkImport((v) => !v)}
              className="shrink-0 rounded-xl bg-[#252830] px-3 py-2 text-xs font-black text-[#A8D0B1]"
            >
              📥 Liste-Import
            </button>
            <button
              type="button"
              onClick={onOpenAddMember}
              className="shrink-0 rounded-xl bg-[#6FB3A2] px-3 py-2 text-xs font-black text-[#060708]"
            >
              + Neu
            </button>
          </div>

          {showBulkImport && (
            <div className="space-y-2.5 rounded-2xl border border-[#6FB3A2]/40 bg-[#181A1E] p-3.5">
              <div className="flex items-center justify-between">
                <div className="text-xs font-black text-[#A8D0B1]">
                  📥 Vereinsliste importieren (CSV oder Copy-Paste)
                </div>
                <button
                  type="button"
                  onClick={() => setShowBulkImport(false)}
                  className="text-xs font-bold text-[#8E95A2]"
                >
                  ✕
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <label className="cursor-pointer rounded-lg bg-[#252830] px-3 py-1.5 text-[11px] font-bold text-[#E6C79C]">
                  CSV-Datei wählen
                  <input
                    type="file"
                    accept=".csv,.txt"
                    onChange={handleBulkCsvFile}
                    className="hidden"
                  />
                </label>

                <div className="flex items-center gap-1.5 text-[11px] text-[#9CA3AF]">
                  <span>Standard-PIN:</span>
                  <input
                    type="text"
                    maxLength={4}
                    value={bulkDefaultPin}
                    onChange={(e) =>
                      setBulkDefaultPin(e.target.value.replace(/\D/g, '').slice(0, 4))
                    }
                    className="w-14 rounded-lg border border-[#2E323B] bg-[#131417] px-2 py-1 text-center font-black text-[#F3F4F6]"
                  />
                </div>

                <label className="flex items-center gap-1.5 text-[11px] text-[#D1D5DB]">
                  <input
                    type="checkbox"
                    checked={bulkMarkNew}
                    onChange={(e) => setBulkMarkNew(e.target.checked)}
                  />
                  <span>Als «Neu im Club»</span>
                </label>
              </div>

              <textarea
                rows={4}
                value={bulkText}
                onChange={(e) => setBulkText(e.target.value)}
                placeholder={`Beispiel:\nMax; Muster; MaxPower; +41 79 123 45 67; C8; 1234`}
                className="w-full rounded-xl border border-[#2E323B] bg-[#131417] px-3 py-2 font-mono text-[11px] text-[#F3F4F6]"
              />

              <button
                type="button"
                disabled={!bulkText.trim()}
                onClick={() => {
                  const imported = parseBulkLines(bulkText);
                  if (imported.length > 0) {
                    onBulkImportMembers(imported);
                    setBulkText('');
                    setShowBulkImport(false);
                  }
                }}
                className="w-full rounded-xl bg-[#6FB3A2] py-2 text-xs font-black text-[#060708] disabled:opacity-40"
              >
                {parseBulkLines(bulkText).length > 0
                  ? `${parseBulkLines(bulkText).length} Profile jetzt erstellen ✓`
                  : 'Profile erstellen'}
              </button>
            </div>
          )}

          <div className="space-y-2">
            {filteredMembers.map((p) => {
              const assignedLeague = activeSeason.leagues.find((l) =>
                l.playerIds.includes(p.id)
              );
              const isEditing = editingPlayerId === p.id;

              return (
                <div
                  key={p.id}
                  className="rounded-2xl border border-[#24272D] bg-[#181A1E] p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <PlayerAvatar
                        player={p}
                        sizeClass="h-9 w-9 text-xs"
                        isConnectAccent={p.connectOnly}
                      />
                      <div className="min-w-0">
                        <div className="truncate text-xs font-black text-[#F3F4F6]">
                          {p.nickname}{' '}
                          <span className="font-normal text-[#8E95A2]">
                            ({p.firstName} {p.lastName})
                          </span>
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10px] text-[#9CA3AF]">
                          <span className="rounded bg-[#131417] px-1.5 py-0.5 font-bold text-[#E6C79C]">
                            {assignedLeague ? assignedLeague.name : 'Ohne Liga'}
                          </span>
                          <span>{p.sttClass}</span>
                          <span>· {p.language || 'Deutsch'}</span>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        if (isEditing) {
                          setEditingPlayerId(null);
                        } else {
                          setEditingPlayerId(p.id);
                          setEditPinValue(p.pin || '1234');
                          setEditSttValue(p.sttClass || 'Hobby');
                        }
                      }}
                      className="shrink-0 rounded-lg bg-[#252830] px-2.5 py-1.5 text-[11px] font-bold text-[#F3F4F6]"
                    >
                      {isEditing ? 'Schliessen' : 'Bearbeiten'}
                    </button>
                  </div>

                  {isEditing && (
                    <div className="mt-3 space-y-2.5 border-t border-[#24272D] pt-2.5 text-xs">
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="mb-1 block text-[10px] font-semibold text-[#8E95A2]">
                            Spieler-PIN (4 Ziffern)
                          </label>
                          <input
                            type="text"
                            inputMode="numeric"
                            maxLength={4}
                            value={editPinValue}
                            onChange={(e) =>
                              setEditPinValue(
                                e.target.value.replace(/\D/g, '').slice(0, 4)
                              )
                            }
                            className="w-full rounded-lg border border-[#2E323B] bg-[#131417] px-2.5 py-1.5 text-xs font-black tracking-widest text-[#F3F4F6]"
                          />
                        </div>

                        <div>
                          <label className="mb-1 block text-[10px] font-semibold text-[#8E95A2]">
                            Spielstärke / Klassierung
                          </label>
                          <select
                            value={editSttValue}
                            onChange={(e) => setEditSttValue(e.target.value)}
                            className="w-full rounded-lg border border-[#2E323B] bg-[#131417] px-2 py-1.5 text-xs font-bold text-[#F3F4F6]"
                          >
                            {STT_LEVEL_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label className="flex items-center gap-1.5 text-[11px] text-[#D1D5DB]">
                          <input
                            type="checkbox"
                            checked={Boolean(p.isNewMember)}
                            onChange={(e) =>
                              onUpdatePlayer({
                                ...p,
                                isNewMember: e.target.checked,
                              })
                            }
                          />
                          <span>«Neu im Club» Badge</span>
                        </label>

                        <div className="flex items-center gap-1.5">
                          {p.id !== currentUser.id && (
                            <button
                              type="button"
                              onClick={() => onDeletePlayer(p.id)}
                              className="rounded-lg bg-rose-950/50 px-2.5 py-1 text-[11px] font-bold text-rose-300 ring-1 ring-rose-500/30"
                            >
                              Löschen
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              onUpdatePlayer({
                                ...p,
                                pin: /^\d{4}$/.test(editPinValue)
                                  ? editPinValue
                                  : p.pin || '1234',
                                sttClass: editSttValue,
                              });
                              setEditingPlayerId(null);
                            }}
                            className="rounded-lg bg-[#6FB3A2] px-3 py-1 text-[11px] font-black text-[#060708]"
                          >
                            Speichern ✓
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {adminTab === 'leagues' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between rounded-2xl border border-[#24272D] bg-[#181A1E] p-3">
            <div>
              <div className="text-xs font-black text-[#F3F4F6]">
                Aktiver Monat: {activeSeason.label}
              </div>
              <div className="text-[10px] text-[#8E95A2]">
                Monatswechsel inkl. automatischem Auf- &amp; Abstieg
              </div>
            </div>
            <button
              type="button"
              onClick={onAdvanceMonth}
              className="rounded-xl bg-[#DE754B] px-3 py-2 text-[11px] font-black text-[#060708]"
            >
              Monat abschliessen →
            </button>
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              value={newLeagueName}
              onChange={(e) => setNewLeagueName(e.target.value)}
              placeholder="Neue Liga (z. B. Liga 3)"
              className="flex-1 rounded-xl border border-[#2E323B] bg-[#181A1E] px-3 py-2 text-xs text-[#F3F4F6]"
            />
            <button
              type="button"
              onClick={() => {
                onCreateLeague(newLeagueName);
                setNewLeagueName('');
              }}
              className="rounded-xl bg-[#DE754B] px-3 py-2 text-xs font-black text-[#060708]"
            >
              + Liga
            </button>
          </div>

          <div className="rounded-2xl border border-[#24272D] bg-[#181A1E] p-3.5">
            <div className="mb-2 text-xs font-black text-[#DE754B]">
              Spieler-Zuteilung ({activeSeason.label})
            </div>
            <div className="space-y-2">
              {players.map((p) => {
                const currentLeague = activeSeason.leagues.find((l) =>
                  l.playerIds.includes(p.id)
                );
                return (
                  <div
                    key={p.id}
                    className="flex items-center justify-between gap-2 rounded-xl bg-[#131417] px-3 py-2"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-xs font-bold text-[#F3F4F6]">
                        {p.nickname}
                      </div>
                      <div className="text-[10px] text-[#8E95A2]">
                        {p.firstName} {p.lastName} · {p.sttClass}
                      </div>
                    </div>

                    <select
                      value={currentLeague ? currentLeague.id : 'paused'}
                      onChange={(e) => onAssignPlayerLeague(p.id, e.target.value)}
                      className="rounded-lg border border-[#2E323B] bg-[#181A1E] px-2.5 py-1.5 text-xs font-bold text-[#F3F4F6]"
                    >
                      {sortedLeagues.map((l) => (
                        <option key={l.id} value={l.id}>
                          {l.name}
                        </option>
                      ))}
                      <option value="paused">Pausiert / ohne Liga</option>
                    </select>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {adminTab === 'results' && (
        <div className="space-y-3">
          <div className="rounded-2xl border border-[#24272D] bg-[#181A1E] px-3.5 py-2.5 text-xs font-bold text-[#F4ECC2]">
            Aktueller Monat: {viewedSeason.label}
          </div>

          <div className="rounded-2xl border border-[#24272D] bg-[#181A1E] p-3.5">
            <div className="mb-2 text-xs font-black text-[#DE754B]">
              LEAGUE-Spiele ({viewedSeason.matches.length})
            </div>
            <div className="space-y-2">
              {viewedSeason.matches.map((m) => {
                const p1 = playersById[m.player1Id];
                const p2 = playersById[m.player2Id];
                const isPlayed = m.score1 !== null && m.score2 !== null;
                return (
                  <div
                    key={m.id}
                    className="flex items-center justify-between gap-2 rounded-xl bg-[#131417] px-3 py-2 text-xs"
                  >
                    <div className="min-w-0">
                      <span className="font-bold text-[#F3F4F6]">
                        {p1?.nickname} vs. {p2?.nickname}
                      </span>
                      <span className="ml-2 font-black text-[#F4ECC2]">
                        {isPlayed ? `${m.score1}:${m.score2}` : 'Offen'}
                      </span>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onSelectMatchToRecord(m)}
                        className="rounded-lg bg-[#252830] px-2.5 py-1 text-[11px] font-bold text-[#F3F4F6]"
                      >
                        {isPlayed ? 'Ändern' : 'Eintragen'}
                      </button>
                      {isPlayed && (
                        <button
                          type="button"
                          onClick={() => onResetLeagueMatch(m.id)}
                          className="rounded-lg bg-rose-950/50 px-2 py-1 text-[11px] font-bold text-rose-300"
                        >
                          Reset
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {adminTab === 'moderation' && (
        <div className="space-y-3">
          <div className="rounded-2xl border border-[#24272D] bg-[#181A1E] p-3.5">
            <div className="text-xs font-black text-[#E6C79C]">
              Admin-PIN ändern
            </div>
            <div className="mt-2 flex gap-2">
              <input
                type="password"
                inputMode="numeric"
                maxLength={4}
                value={newAdminPin}
                onChange={(e) =>
                  setNewAdminPin(e.target.value.replace(/\D/g, '').slice(0, 4))
                }
                placeholder={`Neuer 4-stelliger PIN (aktuell: ${adminPinCode})`}
                className="flex-1 rounded-xl border border-[#2E323B] bg-[#131417] px-3 py-2 text-xs text-[#F3F4F6]"
              />
              <button
                type="button"
                disabled={!/^\d{4}$/.test(newAdminPin)}
                onClick={() => {
                  onChangeAdminPin(newAdminPin);
                  setNewAdminPin('');
                }}
                className="rounded-xl bg-[#6FB3A2] px-3 py-2 text-xs font-black text-[#060708] disabled:opacity-40"
              >
                Speichern
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
