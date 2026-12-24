import { WhatsAppIcon } from '../components/WhatsApp';
import { buildWhatsAppLink } from '../lib/whatsapp';

/** Öffnet WhatsApp mit dem fertigen Einladungstext; dort wählt man selbst, wem man ihn schickt. */
export function InviteButton({ text }) {
  return (
    <a
      href={buildWhatsAppLink('', text)}
      target="_blank"
      rel="noopener noreferrer"
      className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#24272D] text-sm font-bold text-[#DE754B] hover:border-[#DE754B]"
    >
      <WhatsAppIcon className="h-4 w-4" />
      Leute einladen
    </a>
  );
}

/** Variante B: schmale Zeile unter der Box in „Meine Spiele“. */
export function InviteRow({ text }) {
  return (
    <a
      href={buildWhatsAppLink('', text)}
      target="_blank"
      rel="noopener noreferrer"
      className="flex items-center gap-3 rounded-2xl border border-[#24272D] bg-[#181A1E] px-4 py-3"
    >
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#24272D] text-[#F4ECC2]">
        <WhatsAppIcon className="h-4 w-4" />
      </span>
      <span className="min-w-0 flex-1">
        <b className="block text-sm text-[#F3F4F6]">Leute einladen</b>
        <span className="block text-xs text-[#9CA3AF]">WhatsApp mit fertigem Text</span>
      </span>
      <span aria-hidden="true" className="text-xs font-extrabold text-[#DE754B]">
        →
      </span>
    </a>
  );
}
