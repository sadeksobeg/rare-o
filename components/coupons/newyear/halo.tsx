/** A great shamsiya behind the hero oud: the rosette pattern drawn in gold lines. */
function star(n: number, r1: number, r2: number, rot = 0) {
  const pts: string[] = [];
  for (let i = 0; i < n * 2; i++) {
    const a = rot + (Math.PI * i) / n - Math.PI / 2;
    const r = i % 2 === 0 ? r1 : r2;
    pts.push(`${(100 + Math.cos(a) * r).toFixed(2)},${(100 + Math.sin(a) * r).toFixed(2)}`);
  }
  return pts.join(" ");
}
function square(r: number, rot: number) {
  return [0, 1, 2, 3]
    .map((i) => {
      const a = rot + (Math.PI / 2) * i;
      return `${(100 + Math.cos(a) * r).toFixed(2)},${(100 + Math.sin(a) * r).toFixed(2)}`;
    })
    .join(" ");
}

export function Halo() {
  return (
    <svg className="ny-halo" viewBox="0 0 200 200" aria-hidden>
      <g fill="none" style={{ stroke: "var(--amber-400)" }} strokeWidth="0.35">
        <circle cx="100" cy="100" r="98" />
        <circle cx="100" cy="100" r="94" strokeDasharray="0.6 2.2" />
        <circle cx="100" cy="100" r="80" />
        {Array.from({ length: 8 }, (_, i) => (
          <polygon key={`s${i}`} points={square(80, (Math.PI / 16) * i)} opacity="0.55" />
        ))}
        <polygon points={star(16, 80, 58)} />
        <polygon points={star(8, 56, 30, Math.PI / 8)} />
        <circle cx="100" cy="100" r="28" />
        <polygon points={star(8, 26, 14)} />
        {Array.from({ length: 48 }, (_, i) => {
          const a = (Math.PI * 2 * i) / 48;
          return <line key={`t${i}`} x1={100 + Math.cos(a) * 84} y1={100 + Math.sin(a) * 84} x2={100 + Math.cos(a) * (i % 2 ? 88 : 91)} y2={100 + Math.sin(a) * (i % 2 ? 88 : 91)} />;
        })}
      </g>
    </svg>
  );
}
