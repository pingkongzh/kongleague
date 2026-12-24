import { WhatsAppIcon } from '../components/WhatsApp';
import { buildWhatsAppLink } from '../lib/whatsapp';
import { inviteText } from './invite';

/** Öffnet WhatsApp mit dem fertigen Einladungstext; dort wählt man selbst, wem man ihn schickt. */
export function InviteButton({ registered, season, nextMonth }) {
  return (
    <div className="pt-1 pb-1">
      <p className="text-[17px] font-black text-[#F4ECC2]">Wer fehlt noch?</p>
      <a
        href={buildWhatsAppLink('', inviteText({ registered, season, nextMonth }))}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-2.5 inline-flex h-11 items-center gap-2 rounded-xl border border-[#DE754B]/70 px-4 text-sm font-bold text-[#DE754B] hover:border-[#DE754B] hover:bg-[#291711]"
      >
        <WhatsAppIcon className="h-4 w-4" />
        Club-Freunde einladen
      </a>
      <p className="mt-2 text-xs text-[#9CA3AF]">Nur für PINGKONG-Mitglieder</p>
    </div>
  );
}
