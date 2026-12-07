
export function PlatformInfoModal({ onClose }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-3 sm:items-center">
      <div className="max-h-[88vh] w-full max-w-md space-y-3.5 overflow-y-auto rounded-2xl border border-[#DE754B]/45 bg-[#14161A] p-4 shadow-2xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#DE754B] text-xs font-black text-[#060708]">
              i
            </span>
            <h3 className="text-sm font-black text-[#F4ECC2]">So funktioniert die Liga</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-[#202329] px-2.5 py-1 text-xs font-bold text-[#9CA3AF] hover:text-[#F4ECC2]"
          >
            ✕
          </button>
        </div>

        <p className="text-xs leading-relaxed text-[#D1D5DB]">
          <strong className="text-[#F4ECC2]">PINGKONG LEAGUE</strong> ist die freiwillige
          Monatsliga unseres Clubs.
        </p>

        <div className="rounded-xl border border-[#DE754B]/40 bg-[#291711]/55 p-3">
          <ul className="space-y-1 text-[11px] text-[#E5E7EB]">
            <li>• Ligen mit 3–5 Spielern pro Kalendermonat, jeder gegen jeden</li>
            <li>• Best-of-5, 2 Punkte pro Sieg</li>
            <li>
              • Rangfolge: Punkte → gespielte Partien → Satzdifferenz → gewonnene Sätze →
              direkte Begegnung → Los
            </li>
            <li>
              • Am Monatsende steigt pro Liga einer auf und einer ab. Aufsteigen kann nur, wer
              die Pflichtspiele (alle Gegner bis auf einen) gespielt hat
            </li>
            <li>• Wer im Monat kein Spiel hat, wird für den Folgemonat gesperrt und kann sich mit einem Klick wieder anmelden</li>
            <li>• Termine direkt per 1-Klick-WhatsApp abmachen</li>
          </ul>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full rounded-xl bg-[#DE754B] py-2.5 text-xs font-black text-[#060708]"
        >
          Verstanden ✓
        </button>
      </div>
    </div>
  );
}
