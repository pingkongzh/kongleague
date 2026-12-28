// x/y wie in KongScene (200 × 140), size in Pixeln, seconds: Dauer eines Funkelns. Links vom Bild stehen Sterne nur
// am Computer, auf dem Handy ist dort die Schrift.
const STARS = [
  { x: 50, y: 92, size: 2.5, seconds: 4.6 },
  { x: 57, y: 10, size: 2, seconds: 5.8 },
  { x: 54, y: 126, size: 2, seconds: 5.2 },
  { x: 146, y: 14, size: 2.5, seconds: 5 },
  { x: 163, y: 30, size: 2, seconds: 6.4 },
  { x: 177, y: 44, size: 3, seconds: 4.2 },
  { x: 152, y: 62, size: 2, seconds: 5.6 },
  { x: 180, y: 74, size: 2, seconds: 6.8 },
  { x: 166, y: 88, size: 3, seconds: 4.8 },
  { x: 148, y: 112, size: 2, seconds: 6 },
  { x: 172, y: 120, size: 2.5, seconds: 5.4 },
  { x: 12, y: 24, size: 2.5, seconds: 5.2, wide: true },
  { x: -14, y: 72, size: 2, seconds: 6.2, wide: true },
  { x: -38, y: 16, size: 2, seconds: 4.8, wide: true },
  { x: -66, y: 104, size: 2.5, seconds: 5.6, wide: true },
  { x: -92, y: 46, size: 3, seconds: 4.4, wide: true },
  { x: -120, y: 122, size: 2, seconds: 6.6, wide: true },
];

/**
 * Sterne hinter dem Hochhaus. Sie funkeln sanft und versetzt, solange die Vorschau offen ist: nur über die Deckkraft,
 * das braucht kaum Akku. Wer auf dem Handy Bewegungen reduziert hat, sieht sie ruhig leuchten.
 */
export function KongStars({ width, height }) {
  return (
    <div
      aria-hidden="true"
      className="absolute right-0 bottom-0 h-full"
      style={{ aspectRatio: `${width} / ${height}` }}
    >
      {STARS.map(({ x, y, size, seconds, wide }, i) => (
        <span
          key={x}
          className={`absolute rounded-full bg-[#F4ECC2] opacity-45 motion-safe:animate-twinkle ${wide ? 'hidden sm:block' : ''}`}
          style={{
            left: `${(x / width) * 100}%`,
            top: `${(y / height) * 100}%`,
            width: size,
            height: size,
            animationDuration: `${seconds}s`,
            animationDelay: `${-i * 1.7}s`,
          }}
        />
      ))}
    </div>
  );
}
