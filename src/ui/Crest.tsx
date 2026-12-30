// Huy hiệu bìa: vương miện lá sồi, bảng gỗ viền đồng và dải ruy-băng. Chữ là HTML để mọi ngôn ngữ tự xuống dòng.
const LEAF = 'M0 0C6-10 20-11 26-3c-5 1-5 4-2 6-6 0-7 3-5 6C11 10 3 8 0 0Z';

function Spray({ flip }: { flip?: boolean }) {
  return (
    <g transform={flip ? 'translate(240 0) scale(-1 1)' : undefined}>
      <path d="M104 44C82 44 60 36 44 20" fill="none" stroke="#c99743" strokeWidth="2.5" strokeLinecap="round" />
      {([[92, 42, 192, 1], [76, 37, 236, 0.95], [62, 30, 176, 0.9], [50, 24, 244, 0.85], [88, 43, 118, 0.7], [66, 33, 110, 0.65]] as const).map(([x, y, a, s], i) => (
        <path key={i} d={LEAF} transform={`translate(${x} ${y}) rotate(${a}) scale(${s})`} fill={i % 2 ? '#6f9a3c' : '#88b347'} stroke="#2f451c" strokeWidth="1.4" />
      ))}
    </g>
  );
}

export function Crest({ name, sub }: { name: string; sub: string }) {
  return (
    <header className="logo">
      <svg className="logo__crown" viewBox="0 0 240 52" aria-hidden="true">
        <Spray />
        <Spray flip />
        <path d="M97 42L92 16l15 11L120 5l13 22 15-11-5 26Z" fill="#f7c95a" stroke="#6b4308" strokeWidth="3" strokeLinejoin="round" />
        <path d="M98 45h44v6H98Z" fill="#e0a937" stroke="#6b4308" strokeWidth="2" />
        <circle cx="120" cy="31" r="5.500" fill="#ff8f3c" stroke="#6b4308" strokeWidth="2" />
      </svg>
      <div className="logo__board">
        <h1 className="logo__name">{name}</h1>
      </div>
      <p className="logo__sub">{sub}</p>
    </header>
  );
}
