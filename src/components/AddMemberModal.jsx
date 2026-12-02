import { useState } from 'react';
import { PlayerAvatar } from './PlayerAvatar';
import { WhatsAppPhoneField } from './WhatsAppPhoneField';
import { LANGUAGE_OPTIONS, PLAYSTYLE_OPTIONS, STT_LEVEL_OPTIONS } from '../lib/constants';
import { normalizeWhatsAppPhone } from '../lib/phone';

export function AddMemberModal({ activeSeason, onAdd, onClose }) {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [nickname, setNickname] = useState('');
  const [phone, setPhone] = useState('');
  const [sttClass, setSttClass] = useState('Hobby');
  const [language, setLanguage] = useState('Deutsch');
  const [playstyle, setPlaystyle] = useState('Allround');
  const [connectOnly, setConnectOnly] = useState(true);
  const [leagueId, setLeagueId] = useState(activeSeason.leagues[1]?.id || '');
  const [avatarUrl, setAvatarUrl] = useState('');

  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setAvatarUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!nickname.trim()) return;
    onAdd(
      {
        id: `p-${Date.now()}`,
        firstName: firstName.trim() || nickname.trim(),
        lastName: lastName.trim(),
        nickname: nickname.trim(),
        pin: '1234',
        avatarUrl,
        phone: normalizeWhatsAppPhone(phone),
        sttClass,
        language,
        playstyle,
        connectOnly,
        isNewMember: true,
        joinedLabel: 'Nov 2026',
        typicalHallDays: ['Mi'],
      },
      connectOnly ? '' : leagueId
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-3 sm:items-center">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md space-y-3 rounded-2xl border border-[#2E323B] bg-[#181A1E] p-4 shadow-2xl"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-black text-[#F3F4F6]">
            Neues Mitglied erfassen
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="text-xs font-bold text-[#8E95A2]"
          >
            ✕
          </button>
        </div>

        <div className="flex items-center gap-3 rounded-xl border border-[#24272D] bg-[#131417] p-2.5">
          <PlayerAvatar
            player={{ firstName, lastName, nickname, avatarUrl }}
            sizeClass="h-12 w-12 text-sm"
            isConnectAccent
          />
          <div>
            <label className="inline-block cursor-pointer rounded-lg bg-[#6FB3A2] px-2.5 py-1 text-[11px] font-black text-[#060708]">
              Foto wählen
              <input
                type="file"
                accept="image/*"
                onChange={handlePhotoUpload}
                className="hidden"
              />
            </label>
            <div className="mt-1 text-[10px] text-[#8E95A2]">
              Erscheint direkt bei «Neu im Club»
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <input
            type="text"
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
            placeholder="Vorname"
            className="rounded-xl border border-[#2E323B] bg-[#131417] px-3 py-2 text-xs text-[#F3F4F6]"
          />
          <input
            type="text"
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
            placeholder="Nachname"
            className="rounded-xl border border-[#2E323B] bg-[#131417] px-3 py-2 text-xs text-[#F3F4F6]"
          />
        </div>

        <input
          type="text"
          required
          value={nickname}
          onChange={(e) => setNickname(e.target.value)}
          placeholder="Nickname *"
          className="w-full rounded-xl border border-[#2E323B] bg-[#131417] px-3 py-2 text-xs font-bold text-[#F3F4F6]"
        />

        <WhatsAppPhoneField
          value={phone}
          onChange={setPhone}
          placeholder="+41 79 123 45 67"
        />

        <div>
          <label className="mb-1 block text-[11px] font-semibold text-[#8E95A2]">
            Spielstärke / Klassierung
          </label>
          <select
            value={sttClass}
            onChange={(e) => setSttClass(e.target.value)}
            className="w-full rounded-xl border border-[#2E323B] bg-[#131417] px-2.5 py-2 text-xs font-bold text-[#F3F4F6]"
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
                onClick={() => setPlaystyle(opt.value)}
                className={`rounded-xl py-2 text-[11px] font-black transition ${
                  playstyle === opt.value
                    ? 'bg-[#6FB3A2] text-[#060708]'
                    : 'border border-[#2E323B] bg-[#131417] text-[#9CA3AF]'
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
                onClick={() => setLanguage(opt.value)}
                className={`rounded-xl py-2 text-[11px] font-black transition ${
                  language === opt.value
                    ? 'bg-[#6FB3A2] text-[#060708]'
                    : 'border border-[#2E323B] bg-[#131417] text-[#9CA3AF]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2 rounded-xl border border-[#24272D] bg-[#131417] p-2.5 text-xs">
          <label className="flex items-center gap-2 text-[#E5E7EB]">
            <input
              type="radio"
              checked={connectOnly}
              onChange={() => setConnectOnly(true)}
            />
            <span>Ohne Liga (pausiert)</span>
          </label>
          <label className="flex items-center gap-2 text-[#E5E7EB]">
            <input
              type="radio"
              checked={!connectOnly}
              onChange={() => setConnectOnly(false)}
            />
            <span>Mit Liga (Monatsliga)</span>
          </label>

          {!connectOnly && (
            <select
              value={leagueId}
              onChange={(e) => setLeagueId(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#2E323B] bg-[#181A1E] px-2.5 py-1.5 text-xs text-[#F3F4F6]"
            >
              {activeSeason.leagues.map((l) => (
                <option key={l.id} value={l.id}>
                  Einstieg in {l.name}
                </option>
              ))}
            </select>
          )}
        </div>

        <button
          type="submit"
          className="w-full rounded-xl bg-[#6FB3A2] py-2.5 text-xs font-black text-[#060708]"
        >
          Mitglied hinzufügen
        </button>
      </form>
    </div>
  );
}
