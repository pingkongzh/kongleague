import { HeaderKong } from './HeaderKong';

/** Ladezeichen: Kong spielt den Ball mit dem Hintern hoch, immer wieder. Bewegung siehe .kong-loading in index.css. */
export function LoadingKong() {
  return (
    <div role="status" className="kong-loading relative text-[#DE754B]">
      <HeaderKong className="h-full w-full" />
      <span data-part="ball" className="absolute -translate-1/2 rounded-full bg-[#F4ECC2]" />
      <span className="sr-only">Lädt</span>
    </div>
  );
}
