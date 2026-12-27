import { buildWhatsAppLink } from '../lib/whatsapp';

export function WhatsAppIcon({ className = 'h-3.5 w-3.5' }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="currentColor"
      aria-hidden="true"
      className={`${className} shrink-0`}
    >
      <path d="M16.004 3.2c-7.06 0-12.8 5.736-12.8 12.796 0 2.256.592 4.46 1.716 6.4L3.1 29.02l6.8-1.784a12.74 12.74 0 0 0 6.104 1.556h.004c7.056 0 12.792-5.736 12.792-12.796 0-3.416-1.332-6.628-3.748-9.044A12.71 12.71 0 0 0 16.004 3.2Zm0 23.432h-.004a10.6 10.6 0 0 1-5.404-1.48l-.388-.232-4.036 1.06 1.076-3.936-.252-.404a10.57 10.57 0 0 1-1.624-5.644c0-5.864 4.772-10.636 10.636-10.636 2.84 0 5.508 1.108 7.516 3.116a10.56 10.56 0 0 1 3.112 7.52c0 5.864-4.772 10.636-10.632 10.636Zm5.832-7.964c-.32-.16-1.892-.932-2.184-1.04-.292-.108-.504-.16-.716.16-.212.32-.824 1.04-1.012 1.252-.184.212-.372.24-.692.08-.32-.16-1.352-.496-2.572-1.584-.952-.848-1.592-1.896-1.78-2.216-.184-.32-.02-.492.14-.652.144-.144.32-.372.48-.56.16-.184.212-.32.32-.532.108-.212.052-.4-.028-.56-.08-.16-.716-1.728-.984-2.368-.26-.62-.52-.536-.716-.548h-.612c-.212 0-.56.08-.852.4-.292.32-1.116 1.092-1.116 2.66 0 1.568 1.144 3.084 1.304 3.296.16.212 2.248 3.432 5.444 4.812.76.328 1.352.524 1.816.672.764.244 1.46.208 2.008.128.612-.092 1.892-.772 2.16-1.52.268-.748.268-1.388.188-1.52-.08-.132-.292-.212-.612-.372Z" />
    </svg>
  );
}

// Farben: grün in der alten Version; die neue App nimmt orange, voll oder nur Zeichen und Rand (wie „Support“)
const TONES = {
  green: {
    button: 'bg-[#1F3A2E] text-[#25D366] ring-1 ring-[#25D366]/35 hover:bg-[#27493A] hover:text-emerald-200',
    label: 'text-emerald-300',
  },
  orange: { button: 'bg-[#DE754B] text-[#060708] hover:bg-[#E8875F]', label: '' },
  outline: {
    button: 'bg-[#14161A] text-[#DE754B] ring-1 ring-[#DE754B]/50 hover:bg-[#291711]',
    label: 'text-[#F4ECC2]',
  },
};

export function WhatsAppActionButton({
  phone,
  message,
  label = 'WhatsApp',
  compact = false,
  title,
  tone = 'green',
}) {
  return (
    <a
      href={buildWhatsAppLink(phone, message)}
      target="_blank"
      rel="noopener noreferrer"
      title={title || message}
      className={`inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg font-bold transition ${TONES[tone].button} ${
        compact ? 'px-2 py-1 text-[10px]' : 'px-2.5 py-1.5 text-[11px]'
      }`}
    >
      <WhatsAppIcon className={compact ? 'h-3.5 w-3.5' : 'h-4 w-4'} />
      {label && <span className={TONES[tone].label}>{label}</span>}
    </a>
  );
}
