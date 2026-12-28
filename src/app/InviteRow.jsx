import { WhatsAppIcon } from '../components/WhatsApp';

/**
 * „Wer fehlt noch?“ – letzte Zeile der Box „Deine Teilnahme im …“, mit einem freien Platz.
 * href: WhatsApp mit dem fertigen Einladungstext; dort wählt man selbst, wem man ihn schickt.
 */
export function InviteRow({ href }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="flex min-h-16 items-center gap-3 border-t border-[#24272D]"
    >
      <span
        aria-hidden="true"
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-[1.5px] border-dashed border-[#DE754B] text-[#DE754B]"
      >
        <svg width="14" height="14" viewBox="0 0 12 12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
          <path d="M6 1v10M1 6h10" />
        </svg>
      </span>
      <span className="min-w-0 flex-1">
        <b className="block text-sm font-extrabold text-[#F4ECC2]">Wer fehlt noch?</b>
        <span className="block text-xs text-[#9CA3AF] max-[339px]:text-[11px]">
          Hol deinen Buddy mit in die Liga<span className="sr-only"> per WhatsApp</span>
        </span>
      </span>
      <WhatsAppIcon className="h-5 w-5 text-[#DE754B]" />
    </a>
  );
}
