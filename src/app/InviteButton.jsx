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
