import { useEffect, useState } from 'react';
import { ChevronLeft } from 'lucide-react';
import { PingkongLogo } from '../components/Logo';
import { SupportButton } from '../components/SupportButton';
import { PrivacyModal } from './Privacy';
import { RulesModal } from './RulesModal';
import { StartScreen } from './StartScreen';
import { checkClubCode, login, register, takeLoginNotice } from '../backend/auth';
import { STT_LEVEL_OPTIONS } from '../lib/constants';
import { toE164 } from '../lib/phone';
import { InstallHint } from './InstallHint';
import { useHoldUpdate } from './appUpdate';
import { Button, Card, CodeInput, Label, Notice, PinInput, Select, TextInput } from './ui';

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
          : error.message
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
      <p className="text-center text-[11px] text-[#8E95A2]">
        PIN vergessen? Ein Club-Admin setzt dir einen neuen.
      </p>
    </form>
  );
}

const CLUB_CODE_LENGTH = 4;

/** Zuerst der Club-Code, das übrige Formular erscheint erst, wenn er stimmt. */
function RegisterForm() {
  const [codeOk, setCodeOk] = useState(false);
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

  // Prüft von selbst, sobald die letzte Ziffer steht
  const enterCode = async (clubCode) => {
    if (busy) return;
    set('clubCode')(clubCode);
    setError({ message: '', field: '' });
    if (clubCode.length < CLUB_CODE_LENGTH) return;
    setBusy(true);
    try {
      await checkClubCode(clubCode);
      setCodeOk(true);
    } catch (err) {
      setError({ message: err.message, field: err.field || '' });
      set('clubCode')('');
    } finally {
      setBusy(false);
    }
  };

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
      if (err.field === 'clubCode') {
        set('clubCode')('');
        setCodeOk(false);
      }
      setError({ message: err.message, field: err.field || '' });
    } finally {
      setBusy(false);
    }
  };

  if (!codeOk) {
    return (
      <div className="space-y-4 py-2 text-center">
        <Label htmlFor="reg-code" hint="Nur für Members. Den Code bekommst du von PINGKONG.">
          Club-Code
        </Label>
        <CodeInput id="reg-code" length={CLUB_CODE_LENGTH} value={form.clubCode} onChange={enterCode} />
        {busy && (
          <p role="status" className="text-xs text-[#8E95A2]">
            Prüfen …
          </p>
        )}
        {error.message && <Notice tone="error">{error.message}</Notice>}
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <Label htmlFor="reg-name" hint="So sehen dich die anderen in Tabelle und Spielplan.">
        Nickname
      </Label>
      <TextInput
        id="reg-name"
        placeholder="z. B. Schmetterking"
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

      {error.message && <Notice tone="error">{error.message}</Notice>}
      <p className="text-center text-[11px] leading-normal text-[#8E95A2]">
        Deine Nummer und dein Profil sehen nur Mitglieder.{' '}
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

export function SignInScreen() {
  // z. B. nach einem PIN-Reset: warum man sich neu anmelden muss
  const [notice] = useState(takeLoginNotice);
  // Mit Hinweis direkt zur Anmeldung, sonst würde ihn auf der Startseite niemand sehen
  const [showStart, setShowStart] = useState(!notice);
  const [mode, setMode] = useState('login');
  const [showInfo, setShowInfo] = useState(false);
  useHoldUpdate(showInfo);

  // Eigener Eintrag im Verlauf, damit auch die Zurück-Geste des Handys zur Startseite führt
  useEffect(() => {
    if (window.history.state?.signIn) window.history.replaceState(null, '');
    const onPopState = (e) => setShowStart(!e.state?.signIn);
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const open = (tab) => {
    window.history.pushState({ signIn: true }, '');
    setMode(tab);
    setShowStart(false);
    window.scrollTo(0, 0);
  };

  const back = () => {
    if (window.history.state?.signIn) window.history.back();
    else setShowStart(true);
  };

  if (showStart) {
    return (
      <>
        <StartScreen
          onLogin={() => open('login')}
          onRegister={() => open('register')}
          onShowInfo={() => setShowInfo(true)}
        />
        {showInfo && <RulesModal onClose={() => setShowInfo(false)} />}
      </>
    );
  }

  return (
    <div className="mx-auto max-w-md space-y-5 px-4 py-8">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={back}
          aria-label="Zurück zur Startseite"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#2B2F37] bg-[#14161A] text-[#D1D5DB] hover:border-[#DE754B]"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <PingkongLogo className="h-12 w-12 text-[#F4ECC2]" />
        <div>
          <div className="text-lg font-black tracking-[0.14em] text-[#F4ECC2] uppercase">PINGKONG</div>
          <div className="text-xs font-bold tracking-[0.16em] text-[#DE754B] uppercase">LEAGUE</div>
        </div>
      </div>

      <InstallHint beforeLogin />

      <Card className="space-y-4">
        <div className="grid grid-cols-2 gap-1 rounded-xl bg-[#14161A] p-1 ring-1 ring-[#DE754B]/25">
          {[
            { id: 'login', label: 'Anmelden' },
            { id: 'register', label: 'Registrieren' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setMode(t.id)}
              className={`rounded-lg py-2 text-xs font-bold transition ${
                mode === t.id ? 'bg-[#DE754B] text-[#060708]' : 'text-[#8E95A2] hover:text-[#F4ECC2]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        {mode === 'login' ? <LoginForm notice={notice} /> : <RegisterForm />}
      </Card>

      <div className="flex flex-wrap items-center justify-center gap-2">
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
      {showInfo && <RulesModal onClose={() => setShowInfo(false)} />}
    </div>
  );
}
