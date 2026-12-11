import { buildWhatsAppLink } from '../lib/whatsapp';
import { WhatsAppIcon } from './WhatsApp';

/** WhatsApp-Nummer für den Support-Knopf. Steht bewusst im Code: Der Knopf erscheint auch vor dem Login. */
export const SUPPORT_PHONE = '+41767380601';

/** Schwebender Support-Knopf unten rechts, im Stil von „So funktioniert die Liga“; öffnet direkt einen WhatsApp-Chat. */
export function SupportButton() {
  return (
    <a
      href={buildWhatsAppLink(SUPPORT_PHONE, 'Hoi, ich habe eine Frage zur PINGKONG League:')}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Support per WhatsApp"
      className="fixed right-4 bottom-[calc(1rem+env(safe-area-inset-bottom))] z-40 flex h-10 items-center gap-2 rounded-full bg-[#14161A] pr-3.5 pl-3 text-xs font-bold text-[#F4ECC2] no-underline shadow-lg shadow-black/50 ring-1 ring-[#DE754B]/50 hover:bg-[#291711]"
    >
      <span className="text-[#DE754B]">
        <WhatsAppIcon className="h-[18px] w-[18px]" />
      </span>
      Support
    </a>
  );
}
