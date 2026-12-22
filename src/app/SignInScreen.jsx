import { useState } from 'react';
import { ChevronLeft } from 'lucide-react';
import { PingkongLogo } from '../components/Logo';
import { StartScreen } from './StartScreen';
import { SupportButton } from '../components/SupportButton';
import { PrivacyModal } from './Privacy';
import { RulesModal } from './RulesModal';
import { login, register, takeLoginNotice } from '../backend/auth';
import { STT_LEVEL_OPTIONS } from '../lib/constants';
import { toE164 } from '../lib/phone';
import { useHoldUpdate } from './appUpdate';
import { Button, Label, Notice, PinInput, Select, TextInput } from './ui';

function LoginForm({ notice }) {
  const [phone, setPhone] = useState('');
  const [pin, setPin] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  // notice: Sie wird nur einmal gezeigt und wäre nach dem Neuladen weg
  useHoldUpdate(Boolean(phone || pin || busy || notice));

  const submit = async (e) => {
    e.preventDefault();
    setMessage('');
    setBusy(true);
    try {
      await login(phone, pin);
    } catch (error) {
      setMessage(
        error.attemptsLeft
          ? `${error.message}. Noch ${error.attemptsLeft} Versuch${error.attemptsLeft === 1 ? '' : 'e'}.`
          : error.message,
      );
      setPin('');
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-3">
      <Label htmlFor="login-phone">WhatsApp-Nummer</Label>
      <TextInput
        id="login-phone"
        type="tel"
        autoComplete="tel"
        placeholder="079 123 45 67"
        value={phone}
        onChange={(e) => setPhone(e.target.value)}
        required
      />
      <Label htmlFor="login-pin">PIN (6-stellig)</Label>
      <PinInput id="login-pin" value={pin} onChange={setPin} required />
      {notice && !message && <Notice>{notice}</Notice>}
      {message && <Notice tone="error">{message}</Notice>}
      <Button type="submit" className="w-full" disabled={busy || pin.length !== 6 || !phone}>
        {busy ? 'Anmelden …' : 'Anmelden'}
      </Button>
      <p className="text-center text-[11px] text-[#8E95A2]">PIN vergessen? Ein Club-Admin setzt dir einen neuen.</p>
    </form>
  );
}

function RegisterForm() {
  const [showPrivacy, setShowPrivacy] = useState(false);
  const [form, setForm] = useState({
    displayName: '',
    phone: '',
    sttClass: '',
    pin: '',
    pinRepeat: '',
    clubCode: '',
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState({ message: '', field: '' });
  useHoldUpdate(showPrivacy || busy || Object.values(form).some(Boolean));
  const set = (field) => (value) => setForm((f) => ({ ...f, [field]: value }));
  const setFromEvent = (field) => (e) => set(field)(e.target.value);

  const phoneValid = toE164(form.phone) !== null;

  const submit = async (e) => {
    e.preventDefault();
    if (form.pin !== form.pinRepeat) {
      setError({ message: 'Die beiden PINs stimmen nicht überein', field: 'pin' });
      return;
    }
    setError({ message: '', field: '' });
    setBusy(true);
    try {
      await register(form);
    } catch (err) {
      setError({ message: err.message, field: err.field || '' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-3">
      <Notice tone="info">
        Die PINGKONG League ist nur für unsere Members. Für die Registrierung brauchst du einen Club-Code.
      </Notice>
      <Label htmlFor="reg-name" hint="So sehen dich die anderen in Tabelle und Spielplan.">
        Nickname
      </Label>
      <TextInput
        id="reg-name"
        autoComplete="name"
        maxLength={40}
        value={form.displayName}
        onChange={setFromEvent('displayName')}
        required
      />

      <Label
        htmlFor="reg-phone"
        hint="Für Terminabsprachen per WhatsApp und als Login. Ausländische Nummer mit Ländervorwahl, z. B. +49 170 1234567."
      >
        WhatsApp-Nummer
      </Label>
      <TextInput
        id="reg-phone"
        type="tel"
        autoComplete="tel"
        placeholder="079 123 45 67"
        value={form.phone}
        onChange={setFromEvent('phone')}
        required
      />
      {form.phone && !phoneValid && (
        <p className="text-[11px] text-amber-300">
          {/^0(?!0)/.test(form.phone.trim()) && !/^07[5-9]/.test(form.phone.replace(/\D/g, ''))
            ? 'Bitte mit Ländervorwahl eingeben, z. B. +49 170 1234567. Ohne Vorwahl gehen nur Schweizer Handynummern (075–079).'
            : 'Bitte eine vollständige Nummer eingeben, z. B. 079 123 45 67 oder +49 170 1234567.'}
        </p>
      )}

      <Label htmlFor="reg-stt" hint="STT-Klassierung oder Selbsteinschätzung. Bestimmt deine Startliga.">
        Dein Level
      </Label>
      <Select id="reg-stt" value={form.sttClass} onChange={setFromEvent('sttClass')} required>
        <option value="" disabled>
          Bitte wählen
        </option>
        {STT_LEVEL_OPTIONS.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </Select>

      <p className="text-[11px] text-[#8E95A2]">Dein PIN besteht aus genau 6 Ziffern, z. B. 482915.</p>
      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-1">
          <Label htmlFor="reg-pin">PIN wählen (6-stellig)</Label>
          <PinInput id="reg-pin" autoComplete="new-password" value={form.pin} onChange={set('pin')} required />
        </div>
        <div className="space-y-1">
          <Label htmlFor="reg-pin2">PIN wiederholen</Label>
          <PinInput
            id="reg-pin2"
            autoComplete="new-password"
            value={form.pinRepeat}
            onChange={set('pinRepeat')}
            required
          />
        </div>
      </div>

      <Label htmlFor="reg-code" hint="Bekommst du vom Club.">
        Club-Code
      </Label>
      <TextInput
        id="reg-code"
        autoCapitalize="characters"
        value={form.clubCode}
        onChange={setFromEvent('clubCode')}
        required
      />

      {error.message && <Notice tone="error">{error.message}</Notice>}
      <p className="text-[11px] leading-normal text-[#8E95A2]">
        Mit der Registrierung bist du einverstanden, dass wir deine Angaben für die Liga speichern. Nickname, Level,
        Profilbild, Resultate und deine WhatsApp-Nummer sehen alle Mitglieder, damit ihr Spiele abmachen könnt.{' '}
        <button
          type="button"
          onClick={() => setShowPrivacy(true)}
          className="font-bold text-[#DE754B] underline underline-offset-2"
        >
          Datenschutz
        </button>
      </p>
      <Button
        type="submit"
        className="w-full"
        disabled={busy || !phoneValid || form.pin.length !== 6 || form.pinRepeat.length !== 6}
      >
        {busy ? 'Registrieren …' : 'Registrieren'}
      </Button>
      <p className="text-center text-[11px] text-[#8E95A2]">
        Neue Spieler steigen ab dem nächsten Monat in die Liga ein.
      </p>
      {showPrivacy && <PrivacyModal onClose={() => setShowPrivacy(false)} />}
    </form>
  );
}

const PAGES = {
  login: { title: 'Anmelden', text: 'Mit deiner WhatsApp-Nummer und deinem PIN.' },
  register: { title: 'Registrieren', text: 'Dein Profil ist in einer Minute erstellt.' },
};

/** Startseite mit Bild; von dort geht es zu „Anmelden“ oder „Registrieren“. */
export function SignInScreen() {
  // z. B. nach einem PIN-Reset: warum man sich neu anmelden muss
  const [notice] = useState(takeLoginNotice);
  // Mit Hinweis direkt zur Anmeldung, sonst würde ihn auf der Startseite niemand sehen
  const [mode, setMode] = useState(notice ? 'login' : 'start');
  const [showInfo, setShowInfo] = useState(false);
  useHoldUpdate(showInfo);

  const open = (next) => {
    setMode(next);
    window.scrollTo(0, 0);
  };
  const info = showInfo && <RulesModal onClose={() => setShowInfo(false)} />;

  if (mode === 'start') {
    return (
      <>
        <StartScreen
          onLogin={() => open('login')}
          onRegister={() => open('register')}
          onShowInfo={() => setShowInfo(true)}
        />
        {info}
      </>
    );
  }

  const other = mode === 'login' ? 'register' : 'login';
  return (
    <div className="mx-auto max-w-md px-5 pt-[calc(env(safe-area-inset-top)+1rem)] pb-9">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => open('start')}
          aria-label="Zurück zur Startseite"
          className="flex h-11 w-11 items-center justify-center rounded-full border border-[#2B2F37] bg-[#14161A] text-[#D1D5DB] hover:border-[#DE754B]"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <PingkongLogo className="h-9 w-9 text-white" />
      </div>

      <h1 className="mt-7 text-2xl font-bold text-[#F3F4F6]">{PAGES[mode].title}</h1>
      <p className="mt-1.5 mb-6 text-[15px] text-[#9CA3AF]">{PAGES[mode].text}</p>

      <div className="[&_[type=submit]]:mt-3 [&_[type=submit]]:min-h-14 [&_[type=submit]]:text-lg [&_input]:min-h-13 [&_input]:bg-[#14161A] [&_select]:min-h-13 [&_select]:bg-[#14161A]">
        {mode === 'login' ? <LoginForm notice={notice} /> : <RegisterForm />}
      </div>

      <p className="mt-4 text-center text-[13px] text-[#9CA3AF]">
        {mode === 'login' ? 'Noch kein Profil?' : 'Schon ein Profil?'}{' '}
        <button
          type="button"
          onClick={() => open(other)}
          className="py-1 font-bold text-[#F4ECC2] underline underline-offset-2"
        >
          {PAGES[other].title}
        </button>
      </p>

      <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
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
      </div>
      {info}
    </div>
  );
}
