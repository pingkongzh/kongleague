// Funken steigen von der glühenden Kuppe auf: kurz vor dem Start und danach, wenn Kong auf dem Dach steht.
// x/y: wo sie losfliegen, vom Zentrum der Kuppe aus, 1 = ihr Rand.
const SPARKS = [
  { x: -1.1, y: -0.1, size: 3, seconds: 3.1 },
  { x: 1.15, y: -0.3, size: 2.5, seconds: 3.7 },
  { x: -0.8, y: -0.6, size: 2, seconds: 2.8 },
  { x: 0.8, y: -0.65, size: 3, seconds: 3.4 },
  { x: -1.25, y: 0.15, size: 2, seconds: 4.1 },
  { x: 1.3, y: 0.15, size: 2, seconds: 2.9 },
  { x: -0.35, y: -0.9, size: 2.5, seconds: 3.9 },
  { x: 0.4, y: -0.95, size: 2, seconds: 3.2 },
];

/** strength: 0 bis 1. Wer auf dem Handy Bewegungen reduziert hat, sieht keine Funken. */
export function KongSparks({ width, height, strength, moon }) {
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
            left: `${((moon.x + x * moon.r) / width) * 100}%`,
            top: `${((moon.y + y * moon.r) / height) * 100}%`,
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
