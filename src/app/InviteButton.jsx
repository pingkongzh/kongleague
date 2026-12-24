import { WhatsAppIcon } from '../components/WhatsApp';
import { buildWhatsAppLink } from '../lib/whatsapp';
import { inviteText } from './invite';

/** Öffnet WhatsApp mit dem fertigen Einladungstext; dort wählt man selbst, wem man ihn schickt. */
export function InviteButton({ registered, season, nextMonth }) {
  return (
    <a
      href={buildWhatsAppLink('', inviteText({ registered, season, nextMonth }))}
      target="_blank"
      rel="noopener noreferrer"
      className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#24272D] text-sm font-bold text-[#DE754B] hover:border-[#DE754B]"
    >
      <WhatsAppIcon className="h-4 w-4" />
      PINGKONG-Freunde einladen
    </a>
  );
}
