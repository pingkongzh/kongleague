import { WhatsAppIcon } from '../components/WhatsApp';
import { buildWhatsAppLink } from '../lib/whatsapp';
import { inviteText } from './invite';

/** Öffnet WhatsApp mit dem fertigen Einladungstext; dort wählt man selbst, wem man ihn schickt. */
export function InviteButton({ registered, season, nextMonth }) {
  const link = {
    href: buildWhatsAppLink('', inviteText({ registered, season, nextMonth })),
    target: '_blank',
    rel: 'noopener noreferrer',
  };
  const variant = window.location.hash;
  if (variant === '#c') {
    return (
      <a
        {...link}
        className="flex items-center gap-3 rounded-xl bg-[#DE754B] px-4 py-3 text-[#060708] hover:bg-[#E8875F]"
      >
        <WhatsAppIcon className="h-7 w-7" />
        <span className="min-w-0 flex-1">
          <b className="block text-base font-black">Bring Club-Freunde mit</b>
          <span className="block text-xs font-semibold">Nur für PINGKONG-Mitglieder</span>
        </span>
        <span aria-hidden="true" className="text-lg font-black">
          →
        </span>
      </a>
    );
  }
  return (
    <div className="pt-1 pb-1">
      {variant !== '#b' && <p className="mb-2.5 text-[17px] font-black text-[#F4ECC2]">Wer fehlt noch?</p>}
      <a
        {...link}
        className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#DE754B] text-[15px] font-black text-[#060708] hover:bg-[#E8875F]"
      >
        <WhatsAppIcon className="h-5 w-5" />
        Club-Freunde einladen
      </a>
      <p className="mt-2 text-center text-xs text-[#9CA3AF]">Nur für PINGKONG-Mitglieder</p>
    </div>
  );
}
