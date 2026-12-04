import { getWhatsAppPhoneHint } from '../lib/phone';

export function WhatsAppPhoneField({ value, onChange, required = false, placeholder = '+41 79 123 45 67' }) {
  const hint = getWhatsAppPhoneHint(value);

  return (
    <div className="space-y-1.5">
      <label className="block text-[11px] font-semibold text-[#8E95A2]">
        WhatsApp-Nummer (mit Ländervorwahl){required ? ' *' : ''}
      </label>

      <input
        type="tel"
        required={required}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={`w-full min-w-0 rounded-xl border bg-[#0F1114] px-3 py-2 text-base sm:text-xs text-[#F3F4F6] focus:outline-none ${
          hint.status === 'warning'
            ? 'border-amber-500/60'
            : hint.status === 'valid'
            ? 'border-[#6FB3A2]/60'
            : 'border-[#2B2F37]'
        }`}
      />

      <div
        className={`flex items-start gap-1.5 rounded-lg px-2.5 py-1.5 text-[10px] leading-snug ${
          hint.status === 'warning'
            ? 'border border-amber-500/35 bg-amber-950/25 text-amber-200'
            : hint.status === 'valid'
            ? 'border border-[#6FB3A2]/35 bg-[#152622]/60 text-[#A8D0B1]'
            : 'bg-[#0F1114]/80 text-[#8E95A2]'
        }`}
      >
        {hint.status === 'warning' ? (
          <span className="shrink-0">⚠️</span>
        ) : hint.status === 'valid' ? (
          <span className="shrink-0">✓</span>
        ) : null}
        <span>{hint.text}</span>
      </div>
    </div>
  );
}
