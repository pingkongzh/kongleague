import { useState } from 'react';
import { HallSchedulePicker } from './HallSchedulePicker';
import { PlayerAvatar } from './PlayerAvatar';
import { WhatsAppPhoneField } from './WhatsAppPhoneField';
import { DAYS_OF_WEEK, LANGUAGE_OPTIONS, PLAYSTYLE_OPTIONS, STT_LEVEL_OPTIONS } from '../lib/constants';
import { normalizeWhatsAppPhone, validateWhatsAppPhone } from '../lib/phone';
import { formatHallScheduleSummary, generateFunnyNickname, getNormalizedHallSchedule } from '../lib/players';

export function PlayerProfileModal({ currentUser, onLogout, onSave, onClose }) {
  const [isEditing, setIsEditing] = useState(false);
  const [form, setForm] = useState({
    ...currentUser,
    language: currentUser.language || 'Deutsch',
    playstyle: currentUser.playstyle || 'Allround',
    typicalHallDays: currentUser.typicalHallDays || [],
    hallSchedule: getNormalizedHallSchedule(currentUser),
  });
  const [newPin, setNewPin] = useState('');
  const [newPinConfirm, setNewPinConfirm] = useState('');
  const [profileError, setProfileError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    setProfileError('');
    if (String(form.phone || '').trim()) {
      const phoneCheck = validateWhatsAppPhone(form.phone);
      if (!phoneCheck.valid) {
        setProfileError(phoneCheck.error);
        return;
      }
    }
    if (newPin || newPinConfirm) {
      if (!/^\d{4}$/.test(newPin)) {
        setProfileError('Der neue Profil-PIN muss genau 4 Ziffern haben.');
        return;
      }
      if (newPin !== newPinConfirm) {
        setProfileError('Die beiden neuen PIN-Eingaben stimmen nicht überein.');
        return;
      }
    }
    const activeDays = DAYS_OF_WEEK.filter(
      (d) => Array.isArray(form.hallSchedule?.[d]) && form.hallSchedule[d].length > 0
    );
    onSave({
      ...form,
      pin: newPin ? newPin : currentUser.pin || '1234',
      phone: normalizeWhatsAppPhone(form.phone),
      typicalHallDays: activeDays,
      hallSchedule: form.hallSchedule || {},
    });
    setNewPin('');
    setNewPinConfirm('');
    setIsEditing(false);
  };

  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setForm((prev) => ({ ...prev, avatarUrl: reader.result }));
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center overflow-x-hidden bg-black/75 p-2.5 sm:items-center sm:p-4">
      <div className="flex max-h-[88dvh] w-full max-w-md flex-col overflow-hidden rounded-2xl border border-[#2E323B] bg-[#181A1E] shadow-2xl">
        <div className="flex shrink-0 items-center justify-between border-b border-[#24272D] px-4 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <PlayerAvatar
              player={isEditing ? form : currentUser}
              sizeClass="h-9 w-9 text-xs"
              isConnectAccent={currentUser.connectOnly}
            />
            <div className="min-w-0">
              <h3 className="truncate text-sm font-black text-[#F3F4F6]">
                {currentUser.nickname}
              </h3>
              <div className="truncate text-[11px] text-[#8E95A2]">
                {currentUser.firstName} {currentUser.lastName}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 rounded-lg bg-[#24272D] px-2.5 py-1 text-xs font-bold text-[#9CA3AF] hover:text-[#F3F4F6]"
          >
            ✕
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain p-3.5 sm:p-4">
          {!isEditing ? (
            <div className="space-y-3">
              <div className="space-y-2 rounded-xl border border-[#24272D] bg-[#131417] p-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[#8E95A2]">Modus</span>
                  <span className="font-bold text-[#E6C79C]">
                    {currentUser.connectOnly ? 'Ohne Liga' : 'LEAGUE'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#8E95A2]">Spielstärke / Klassierung</span>
                  <span className="font-bold text-[#F3F4F6]">
                    {currentUser.sttClass || 'Hobby'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#8E95A2]">Spielstil</span>
                  <span className="font-bold text-[#F4ECC2]">
                    {currentUser.playstyle || 'Allround'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#8E95A2]">Sprache</span>
                  <span className="font-bold text-[#A8D0B1]">
                    {currentUser.language || 'Deutsch'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#8E95A2]">WhatsApp</span>
                  <span className="font-semibold text-[#D1D5DB]">
                    {currentUser.phone || '–'}
                  </span>
                </div>
                <div className="flex items-start justify-between gap-3">
                  <span className="shrink-0 text-[#8E95A2]">Hallentage</span>
                  <span className="text-right font-bold text-[#A8D0B1]">
                    {formatHallScheduleSummary(currentUser) || 'Keine gewählt'}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setForm({
                    ...currentUser,
                    language: currentUser.language || 'Deutsch',
                    playstyle: currentUser.playstyle || 'Allround',
                    typicalHallDays: currentUser.typicalHallDays || [],
                    hallSchedule: getNormalizedHallSchedule(currentUser),
                  });
                  setIsEditing(true);
                }}
                className="w-full rounded-xl bg-[#6FB3A2] py-2.5 text-xs font-black text-[#060708] transition hover:bg-[#82C1B1]"
              >
                Profil bearbeiten
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-2.5">
              <div className="flex items-center gap-3 rounded-xl border border-[#24272D] bg-[#131417] p-2.5">
                <PlayerAvatar
                  player={form}
                  sizeClass="h-11 w-11 text-sm"
                  isConnectAccent={form.connectOnly}
                />
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold text-[#F3F4F6]">Profilfoto</div>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    <label className="cursor-pointer rounded-lg bg-[#252830] px-2.5 py-1 text-[11px] font-bold text-[#E6C79C]">
                      Foto hochladen
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handlePhotoUpload}
                        className="hidden"
                      />
                    </label>
                    {form.avatarUrl && (
                      <button
                        type="button"
                        onClick={() => setForm({ ...form, avatarUrl: '' })}
                        className="rounded-lg bg-[#1C1E24] px-2 py-1 text-[11px] text-[#9CA3AF]"
                      >
                        Entfernen
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={form.firstName}
                  onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                  placeholder="Vorname"
                  className="w-full min-w-0 rounded-xl border border-[#2E323B] bg-[#131417] px-3 py-2 text-base sm:text-xs text-[#F3F4F6]"
                />
                <input
                  type="text"
                  value={form.lastName}
                  onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                  placeholder="Nachname"
                  className="w-full min-w-0 rounded-xl border border-[#2E323B] bg-[#131417] px-3 py-2 text-base sm:text-xs text-[#F3F4F6]"
                />
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={form.nickname}
                  onChange={(e) => setForm({ ...form, nickname: e.target.value })}
                  placeholder="Nickname"
                  className="min-w-0 flex-1 rounded-xl border border-[#2E323B] bg-[#131417] px-3 py-2 text-base sm:text-xs font-bold text-[#F3F4F6]"
                />
                <button
                  type="button"
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      nickname: generateFunnyNickname(prev.firstName, prev.nickname),
                    }))
                  }
                  className="inline-flex shrink-0 items-center justify-center gap-1 rounded-xl border border-[#C8A26E]/35 bg-[#1B1813] px-2.5 py-2 text-[11px] font-bold text-[#E6C79C] transition hover:border-[#C8A26E] hover:bg-[#252018]"
                >
                  <span>🎲</span>
                  <span>Vorschlag</span>
                </button>
              </div>

              <WhatsAppPhoneField
                value={form.phone}
                onChange={(val) => setForm({ ...form, phone: val })}
                placeholder="+41 79 123 45 67"
              />

              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[#8E95A2]">
                  Spielstärke / Klassierung
                </label>
                <select
                  value={form.sttClass || 'Hobby'}
                  onChange={(e) => setForm({ ...form, sttClass: e.target.value })}
                  className="w-full min-w-0 rounded-xl border border-[#2E323B] bg-[#131417] px-2.5 py-2 text-base sm:text-xs font-bold text-[#F3F4F6]"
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
                  Spielstil
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {PLAYSTYLE_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setForm({ ...form, playstyle: opt.value })}
                      className={`rounded-xl py-2 text-[11px] font-black transition ${
                        form.playstyle === opt.value
                          ? 'bg-[#6FB3A2] text-[#060708]'
                          : 'border border-[#2E323B] bg-[#131417] text-[#9CA3AF] hover:text-[#F3F4F6]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[#8E95A2]">
                  Sprache
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {LANGUAGE_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setForm({ ...form, language: opt.value })}
                      className={`rounded-xl py-2 text-[11px] font-black transition ${
                        form.language === opt.value
                          ? 'bg-[#6FB3A2] text-[#060708]'
                          : 'border border-[#2E323B] bg-[#131417] text-[#9CA3AF] hover:text-[#F3F4F6]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[#8E95A2]">
                  Meine typischen Hallentage &amp; Tageszeit
                </label>
                <HallSchedulePicker
                  schedule={form.hallSchedule || {}}
                  onChange={(nextSchedule) =>
                    setForm((prev) => ({ ...prev, hallSchedule: nextSchedule }))
                  }
                />
              </div>

              <div className="rounded-xl border border-[#DE754B]/40 bg-[#131417] p-2.5">
                <label className="mb-1.5 block text-[11px] font-bold text-[#F4ECC2]">
                  4-stelligen Profil-PIN anpassen (optional)
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    value={newPin}
                    onChange={(e) =>
                      setNewPin(e.target.value.replace(/\D/g, '').slice(0, 4))
                    }
                    placeholder="Neuer PIN"
                    className="w-full rounded-xl border border-[#2E323B] bg-[#181A1E] px-2.5 py-2 text-center text-xs font-black tracking-[0.2em] text-[#F4ECC2]"
                  />
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    value={newPinConfirm}
                    onChange={(e) =>
                      setNewPinConfirm(e.target.value.replace(/\D/g, '').slice(0, 4))
                    }
                    placeholder="PIN bestätigen"
                    className="w-full rounded-xl border border-[#2E323B] bg-[#181A1E] px-2.5 py-2 text-center text-xs font-black tracking-[0.2em] text-[#F4ECC2]"
                  />
                </div>
              </div>

              {profileError && (
                <div className="rounded-xl border border-rose-500/40 bg-rose-950/30 px-3 py-2 text-[11px] font-bold text-rose-300">
                  {profileError}
                </div>
              )}

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="rounded-xl border border-[#2E323B] bg-[#131417] py-2.5 text-xs font-bold text-[#9CA3AF] hover:text-[#F3F4F6]"
                >
                  Abbrechen
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#6FB3A2] py-2.5 text-xs font-black text-[#060708]"
                >
                  Speichern ✓
                </button>
              </div>
            </form>
          )}

          <button
            type="button"
            onClick={onLogout}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-rose-500/30 bg-rose-950/20 py-2.5 text-xs font-bold text-rose-300 transition hover:bg-rose-950/35"
          >
            <span>Abmelden &amp; zur Startseite zurück</span>
          </button>
        </div>
      </div>
    </div>
  );
}
