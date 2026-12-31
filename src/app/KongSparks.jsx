// Kurz vor dem Start steigen Funken von der glühenden Kuppe auf. x/y wie in KongScene (200 × 140), wo sie losfliegen.
const SPARKS = [
  { x: 66, y: 20, size: 3, seconds: 3.1 },
  { x: 142, y: 14, size: 2.5, seconds: 3.7 },
  { x: 77, y: 4, size: 2, seconds: 2.8 },
  { x: 131, y: 2, size: 3, seconds: 3.4 },
  { x: 60, y: 28, size: 2, seconds: 4.1 },
  { x: 148, y: 28, size: 2, seconds: 2.9 },
  { x: 92, y: -6, size: 2.5, seconds: 3.9 },
  { x: 116, y: -8, size: 2, seconds: 3.2 },
];

/** strength: 0 bis 1. Wer auf dem Handy Bewegungen reduziert hat, sieht keine Funken. */
export function KongSparks({ width, height, strength }) {
  return (
    <div
      aria-hidden="true"
      className="absolute right-0 bottom-0 h-full motion-reduce:hidden"
      style={{ aspectRatio: `${width} / ${height}` }}
    >
      {SPARKS.slice(0, Math.round(SPARKS.length * strength)).map(({ x, y, size, seconds }, i) => (
        <span
          key={x}
          className="absolute rounded-full bg-[#FFC15A] motion-safe:animate-spark"
          style={{
            left: `${(x / width) * 100}%`,
            top: `${(y / height) * 100}%`,
            width: size,
            height: size,
            animationDuration: `${seconds}s`,
            animationDelay: `${-i * 1.3}s`,
          }}
        />
      ))}
    </div>
  );
}
