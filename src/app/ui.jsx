// Kleine gemeinsame Bausteine der neuen Oberfläche, im Stil der bisherigen App.

import { useEffect, useState } from 'react';

export function Card({ children, className = '' }) {
  return (
    <div className={`rounded-2xl border border-[#24272D] bg-[#181A1E] p-4 ${className}`}>{children}</div>
  );
}

export function Label({ htmlFor, children, hint }) {
  return (
    <label htmlFor={htmlFor} className="block space-y-1">
      <span className="text-xs font-bold text-[#F4ECC2]">{children}</span>
      {hint && <span className="block text-[11px] text-[#8E95A2]">{hint}</span>}
    </label>
  );
}

const inputClass =
  'w-full rounded-xl border border-[#2B2F37] bg-[#0C0D10] px-3 py-2.5 text-base text-[#F3F4F6] outline-none transition focus:border-[#DE754B]';

export function TextInput(props) {
  return <input {...props} className={`${inputClass} ${props.className || ''}`} />;
}

export function Select({ children, ...props }) {
  return (
    <select {...props} className={inputClass}>
      {children}
    </select>
  );
}

/** 6-stelliger PIN: nur Ziffern, Zifferntastatur auf dem Handy. */
export function PinInput({ value, onChange, ...props }) {
  return (
    <input
      {...props}
      type="password"
      inputMode="numeric"
      autoComplete={props.autoComplete || 'current-password'}
      pattern="\d{6}"
      maxLength={6}
      value={value}
      onChange={(e) => onChange(e.target.value.replace(/\D/g, '').slice(0, 6))}
      className={`${inputClass} tracking-[0.5em]`}
    />
  );
}

/**
 * Code aus genau `length` Ziffern in einzelnen Feldern, mit `secret` verdeckt wie ein Passwort. Darüber liegt ein
 * einziges durchsichtiges Eingabefeld, damit Einfügen, Löschen, die Zifferntastatur und Passwortmanager wie gewohnt
 * funktionieren. Nicht `opacity: 0`: Solche Felder lassen manche Passwortmanager aus. Die lange `transition` hält die
 * Hintergrundfarbe zurück, mit der Browser automatisch ausgefüllte Felder einfärben.
 * Die Felder sind immer quadratisch und ein Sechstel der Breite gross: Sechs füllen die Zeile, vier stehen in der Mitte.
 * Bei `secret` ist eine getippte Ziffer kurz zu sehen und wird dann zum Punkt. Was auf einmal kommt (eingefügt oder
 * vom Passwortmanager), erscheint gleich als Punkte.
 */
export function CodeInput({ length, value, onChange, secret = false, ...props }) {
  const current = Math.min(value.length, length - 1);
  const [visible, setVisible] = useState(-1);
  useEffect(() => {
    if (visible < 0) return undefined;
    const timer = window.setTimeout(() => setVisible(-1), 800);
    return () => window.clearTimeout(timer);
  }, [visible]);

  const change = (e) => {
    const next = e.target.value.replace(/\D/g, '').slice(0, length);
    const typedOne = next.length === value.length + 1 && next.startsWith(value);
    setVisible(secret && typedOne ? next.length - 1 : -1);
    onChange(next);
  };
  // Beim Antippen immer hinten weiterschreiben, die Schreibmarke ist ja nicht zu sehen
  const caretToEnd = ({ currentTarget: input }) => {
    const end = input.value.length;
    if (input.selectionStart === input.selectionEnd && input.selectionEnd !== end) input.setSelectionRange(end, end);
  };
  return (
    <div className="relative flex justify-center gap-2">
      <input
        autoComplete="off"
        {...props}
        type={secret ? 'password' : 'text'}
        inputMode="numeric"
        value={value}
        onChange={change}
        onSelect={caretToEnd}
        className="peer absolute inset-0 z-10 h-full w-full cursor-pointer bg-transparent text-base text-transparent caret-transparent outline-none transition-[background-color] duration-[99999s] [-webkit-text-fill-color:transparent] selection:bg-transparent"
      />
      {Array.from({ length }, (_, i) => (
        <div
          key={i}
          aria-hidden="true"
          className={`flex aspect-square w-[calc((100%-2.5rem)/6)] items-center justify-center rounded-xl border border-[#2B2F37] bg-[#0C0D10] text-xl font-black text-[#F4ECC2] transition ${
            i === current && !props.readOnly ? 'peer-focus:border-[#DE754B]' : ''
          }`}
        >
          {secret && value[i] && i !== visible ? '•' : value[i]}
        </div>
      ))}
    </div>
  );
}

/**
 * Neuen PIN wählen und in denselben Feldern wiederholen. `value` ist leer, bis beide Eingaben übereinstimmen.
 * Es bleibt immer dasselbe Eingabefeld, damit die Tastatur am Handy offen bleibt.
 */
export function NewPinInput({ id, value, onChange }) {
  const [first, setFirst] = useState('');
  const [typed, setTyped] = useState('');
  const [different, setDifferent] = useState(false);
  const step = value ? 'done' : first ? 'repeat' : 'choose';

  // Kurz warten, damit auch die letzte Ziffer zu sehen ist, dann in denselben Feldern wiederholen lassen
  useEffect(() => {
    if (step !== 'choose' || typed.length < 6) return undefined;
    const timer = window.setTimeout(() => {
      setFirst(typed);
      setTyped('');
    }, 500);
    return () => window.clearTimeout(timer);
  }, [step, typed]);

  const enter = (pin) => {
    setDifferent(false);
    if (step === 'choose' || pin.length < 6) {
      setTyped(pin);
      return;
    }
    setTyped('');
    if (pin === first) onChange(pin);
    else setDifferent(true);
    setFirst('');
  };

  const restart = () => {
    setFirst('');
    setTyped('');
    setDifferent(false);
    onChange('');
    document.getElementById(id)?.focus();
  };

  const text = {
    choose: ['PIN wählen', '6 Zahlen, damit meldest du dich an.'],
    repeat: ['PIN wiederholen', 'Gib denselben PIN nochmal ein.'],
    done: ['PIN', '✓ Beide Eingaben stimmen überein.'],
  }[step];

  return (
    <div className="space-y-3">
      <div className="flex items-baseline justify-between gap-2">
        <div aria-live="polite">
          <Label htmlFor={id} hint={step === 'done' ? <span className="text-emerald-300">{text[1]}</span> : text[1]}>
            {text[0]}
          </Label>
        </div>
        {step !== 'choose' && (
          <button
            type="button"
            onClick={restart}
            className="-my-2 shrink-0 py-2 text-[11px] font-bold text-[#DE754B] underline underline-offset-2"
          >
            Neu wählen
          </button>
        )}
      </div>
      <CodeInput
        id={id}
        length={6}
        secret
        autoComplete="new-password"
        value={value || typed}
        onChange={enter}
        readOnly={step === 'done'}
        required
      />
      {different && <Notice tone="error">Die beiden PINs waren verschieden. Bitte wähle nochmal einen.</Notice>}
    </div>
  );
}

export function Button({ variant = 'primary', className = '', ...props }) {
  const styles = {
    primary: 'bg-[#DE754B] text-[#060708] hover:bg-[#E8875F] disabled:opacity-50',
    secondary:
      'bg-[#14161A] text-[#F4ECC2] ring-1 ring-[#2B2F37] hover:ring-[#DE754B] disabled:opacity-50',
    danger: 'bg-rose-500/15 text-rose-300 ring-1 ring-rose-500/40 hover:bg-rose-500/25',
  };
  return (
    <button
      type="button"
      {...props}
      className={`rounded-xl px-4 py-2.5 text-sm font-black transition ${styles[variant]} ${className}`}
    />
  );
}

export function Notice({ tone = 'info', children }) {
  const styles = {
    info: 'border-[#DE754B]/35 bg-[#291711]/60 text-[#F4ECC2]',
    error: 'border-rose-500/40 bg-rose-500/10 text-rose-200',
    success: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200',
  };
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={`rounded-xl border px-3 py-2 text-xs ${styles[tone]}`}>
      {children}
    </div>
  );
}

/** Namensliste „A · B · C“, jeder Name öffnet das Spielerprofil. */
export function NameList({ players, onSelect }) {
  return (
    <p className="mt-1 text-xs leading-relaxed text-[#E5E7EB]">
      {players.map((p, i) => (
        <span key={p.id}>
          {i > 0 && <span className="text-[#6B7280]"> · </span>}
          <button
            type="button"
            onClick={() => onSelect?.(p.id)}
            className="underline decoration-[#DE754B]/45 underline-offset-2 hover:text-[#F4ECC2]"
          >
            {p.nickname}
          </button>
        </span>
      ))}
    </p>
  );
}
