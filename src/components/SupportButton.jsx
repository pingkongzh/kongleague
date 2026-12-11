import { buildWhatsAppLink } from '../lib/whatsapp';
import { WhatsAppIcon } from './WhatsApp';

/** WhatsApp-Nummer für den Support-Knopf. Steht bewusst im Code: Der Knopf erscheint auch vor dem Login. */
export const SUPPORT_PHONE = '+41767380601';

/** Support-Knopf in der Fusszeile, im Stil von „So funktioniert die Liga“; öffnet direkt einen WhatsApp-Chat. */
export function SupportButton() {
  return (
    <a
      href={buildWhatsAppLink(SUPPORT_PHONE, 'Hoi, ich habe eine Frage zur PINGKONG League:')}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Support per WhatsApp"
      className="inline-flex items-center gap-1.5 rounded-full bg-[#14161A] py-1.5 pr-3 pl-2.5 text-xs font-bold text-[#F4ECC2] no-underline ring-1 ring-[#DE754B]/50 hover:bg-[#291711]"
    >
      <span className="text-[#DE754B]">
        <WhatsAppIcon className="h-4 w-4" />
      </span>
      Support
    </a>
  );
}
