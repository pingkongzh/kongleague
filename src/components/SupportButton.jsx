import { buildWhatsAppLink } from '../lib/whatsapp';
import { WhatsAppIcon } from './WhatsApp';

/** WhatsApp-Nummer für den Support-Knopf. Steht bewusst im Code: Der Knopf erscheint auch vor dem Login. */
export const SUPPORT_PHONE = '+41767380601';

/** Schwebender Support-Knopf unten rechts, öffnet direkt einen WhatsApp-Chat. */
export function SupportButton() {
  return (
    <a
      href={buildWhatsAppLink(SUPPORT_PHONE, 'Hoi, ich habe eine Frage zur PINGKONG League:')}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Support per WhatsApp"
      className="fixed right-4 bottom-[calc(1rem+env(safe-area-inset-bottom))] z-40 flex h-12 items-center gap-2 rounded-full bg-[#25D366] pr-4 pl-3.5 text-sm font-extrabold text-[#06301A] no-underline shadow-lg shadow-black/40 hover:brightness-105"
    >
      <WhatsAppIcon className="h-5 w-5" />
      Support
    </a>
  );
}
