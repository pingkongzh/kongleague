// x/y wie in KongScene (200 × 140), size in Pixeln, seconds: Dauer eines Funkelns. Links vom Bild stehen Sterne nur
// am Computer, auf dem Handy ist dort die Schrift.
const STARS = [
  { x: 50, y: 92, size: 10, seconds: 2.6 },
  { x: 57, y: 10, size: 3, seconds: 3.4 },
  { x: 54, y: 126, size: 3, seconds: 3 },
  { x: 146, y: 14, size: 10, seconds: 2.8 },
  { x: 163, y: 30, size: 3, seconds: 3.6 },
  { x: 177, y: 44, size: 13, seconds: 2.4 },
  { x: 152, y: 62, size: 3, seconds: 3.2 },
  { x: 180, y: 74, size: 3, seconds: 3.8 },
  { x: 166, y: 88, size: 13, seconds: 2.7 },
  { x: 148, y: 112, size: 3, seconds: 3.5 },
  { x: 172, y: 120, size: 10, seconds: 3.1 },
  { x: 12, y: 24, size: 10, seconds: 3, wide: true },
  { x: -14, y: 72, size: 3, seconds: 3.6, wide: true },
  { x: -38, y: 16, size: 3, seconds: 2.7, wide: true },
  { x: -66, y: 104, size: 10, seconds: 3.2, wide: true },
  { x: -92, y: 46, size: 13, seconds: 2.5, wide: true },
  { x: -120, y: 122, size: 3, seconds: 3.7, wide: true },
];

/** Grosse Sterne haben vier Zacken, sonst sieht man das Funkeln auf dem Handy kaum. */
const GLINT = '[clip-path:polygon(50%_0,57%_43%,100%_50%,57%_57%,50%_100%,43%_57%,0_50%,43%_43%)]';

/**
 * Sterne hinter dem Hochhaus. Sie funkeln versetzt, solange die Vorschau offen ist: nur über Deckkraft und Grösse,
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
          className={`absolute -translate-1/2 bg-[#F4ECC2] opacity-60 motion-safe:animate-twinkle ${size > 3 ? GLINT : 'rounded-full'} ${wide ? 'hidden sm:block' : ''}`}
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
