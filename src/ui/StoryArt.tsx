// Tranh truyện vẽ bằng SVG: nền gradient theo cảnh, nhân vật viền nâu dày, bóng tiếp đất.
import type { ReactNode } from 'react';
import type { ArtId } from '../game/story';

const INK = '#2b170c';
const line = { stroke: INK, strokeWidth: 2.6, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };

interface At {
  x: number;
  y: number;
  s?: number;
  flip?: boolean;
}
/** gốc tọa độ ở chân nhân vật */
const Figure = ({ x, y, s = 1, flip, shadow = 30, children }: At & { shadow?: number; children: ReactNode }) => (
  <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}>
    <ellipse cx="0" cy="2" rx={shadow} ry={shadow / 5} fill="#000" opacity="0.28" />
    {children}
  </g>
);

const Fox = (p: At) => (
  <Figure {...p}>
    <path d="M12 -14 C44 -12 48 -38 36 -48 C38 -30 26 -28 12 -30 Z" fill="#f0701f" {...line} />
    <path d="M36 -48 C46 -42 47 -32 42 -26 L38 -34 Z" fill="#fff5e6" {...line} />
    <path d="M-16 0 C-18 -26 -10 -36 0 -36 C10 -36 18 -26 16 0 Z" fill="#f0701f" {...line} />
    <path d="M-8 0 C-9 -18 -4 -26 0 -26 C4 -26 9 -18 8 0 Z" fill="#fff5e6" />
    <path d="M-24 -50 L-22 -80 L-8 -66 L8 -66 L22 -80 L24 -50 C20 -36 8 -30 0 -28 C-8 -30 -20 -36 -24 -50 Z" fill="#f0701f" {...line} />
    <path d="M-22 -48 C-10 -46 -6 -38 0 -30 C6 -38 10 -46 22 -48 C16 -34 6 -30 0 -28 C-6 -30 -16 -34 -22 -48 Z" fill="#fff5e6" />
    <circle cx="-9" cy="-50" r="3.4" fill={INK} />
    <circle cx="9" cy="-50" r="3.4" fill={INK} />
    <circle cx="0" cy="-36" r="3.6" fill={INK} />
    <path d="M-12 -68 L-9 -80 L-3 -72 L0 -84 L3 -72 L9 -80 L12 -68 Z" fill="#ffcf3f" {...line} strokeWidth={2} />
  </Figure>
);

const Wolf = ({ eyes = '#ff3a22', coat = '#6c6590', crown, ...p }: At & { eyes?: string; coat?: string; crown?: boolean }) => (
  <Figure {...p} shadow={36}>
    <path d="M18 -20 C40 -18 46 -36 44 -46 C36 -38 28 -38 18 -38 Z" fill={coat} {...line} />
    <path d="M-20 0 L-16 -30 C-14 -44 18 -44 22 -28 L24 0 L14 0 L10 -16 L-6 -16 L-8 0 Z" fill={coat} {...line} />
    <path d="M-40 -48 L-24 -56 L-30 -78 L-16 -64 L-6 -80 L-2 -60 C8 -48 0 -32 -12 -32 L-24 -38 Z" fill={coat} {...line} />
    <path d="M-40 -48 L-24 -50 L-26 -42 Z" fill="#3b3558" {...line} strokeWidth={2} />
    <path d="M-22 -58 L-12 -56 L-20 -52 Z" fill={eyes} />
    {crown && <path d="M-26 -74 L-22 -92 L-16 -78 L-10 -94 L-6 -76 Z" fill="#c3ccd9" {...line} strokeWidth={2} />}
  </Figure>
);

const Bear = (p: At) => (
  <Figure {...p}>
    <path d="M-24 0 C-30 -34 -18 -48 0 -48 C18 -48 30 -34 24 0 Z" fill="#8d8a93" {...line} />
    <circle cx="-17" cy="-82" r="8" fill="#8d8a93" {...line} />
    <circle cx="17" cy="-82" r="8" fill="#8d8a93" {...line} />
    <circle cx="0" cy="-64" r="23" fill="#8d8a93" {...line} />
    <ellipse cx="0" cy="-55" rx="12" ry="9" fill="#cfc6ba" />
    <circle cx="0" cy="-59" r="3.6" fill={INK} />
    <circle cx="-9" cy="-68" r="3" fill={INK} />
    <circle cx="9" cy="-68" r="3" fill={INK} />
    <circle cx="-20" cy="-22" r="17" fill="#8a5a37" {...line} />
    <circle cx="-20" cy="-22" r="6" fill="#ffcf3f" {...line} strokeWidth={2} />
  </Figure>
);

const Hare = ({ small, ...p }: At & { small?: boolean }) => (
  <Figure {...p} s={(p.s ?? 1) * (small ? 0.62 : 1)} shadow={22}>
    <ellipse cx="-9" cy="-74" rx="6" ry="21" fill="#fbf3e8" transform="rotate(-10 -9 -74)" {...line} />
    <ellipse cx="9" cy="-74" rx="6" ry="21" fill="#fbf3e8" transform="rotate(10 9 -74)" {...line} />
    <ellipse cx="9" cy="-74" rx="2.4" ry="14" fill="#f2a0b6" transform="rotate(10 9 -74)" />
    <path d="M-14 0 C-17 -22 -8 -30 0 -30 C8 -30 17 -22 14 0 Z" fill={small ? '#fbf3e8' : '#3fb489'} {...line} />
    <circle cx="0" cy="-42" r="18" fill="#fbf3e8" {...line} />
    <circle cx="-7" cy="-45" r="3.2" fill="#5a1c34" />
    <circle cx="7" cy="-45" r="3.2" fill="#5a1c34" />
    <circle cx="0" cy="-37" r="2.6" fill="#f2a0b6" />
  </Figure>
);

const Owl = ({ lift = 0, ...p }: At & { lift?: number }) => (
  <Figure {...p} shadow={24}>
    <g transform={`translate(0 ${-lift})`}>
      <path d="M-14 -36 C-46 -52 -52 -28 -42 -14 C-32 -22 -22 -18 -14 -18 Z" fill="#4d5c94" {...line} />
      <path d="M14 -36 C46 -52 52 -28 42 -14 C32 -22 22 -18 14 -18 Z" fill="#4d5c94" {...line} />
      <ellipse cx="0" cy="-26" rx="18" ry="24" fill="#b9c6e4" {...line} />
      <path d="M-20 -48 L-18 -72 L-6 -62 L6 -62 L18 -72 L20 -48 C16 -34 -16 -34 -20 -48 Z" fill="#b9c6e4" {...line} />
      <circle cx="-8" cy="-50" r="7" fill="#fff" {...line} strokeWidth={2} />
      <circle cx="8" cy="-50" r="7" fill="#fff" {...line} strokeWidth={2} />
      <circle cx="-8" cy="-50" r="3" fill="#8a5606" />
      <circle cx="8" cy="-50" r="3" fill="#8a5606" />
      <path d="M-4 -43 L4 -43 L0 -35 Z" fill="#ffcf5a" {...line} strokeWidth={1.6} />
    </g>
  </Figure>
);

const Bat = ({ x, y, s = 1 }: At) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M-8 0 C-22 -22 -44 -18 -52 -4 C-40 -8 -36 4 -30 6 C-24 -2 -18 2 -12 10 Z M8 0 C22 -22 44 -18 52 -4 C40 -8 36 4 30 6 C24 -2 18 2 12 10 Z" fill="#4c2f66" {...line} />
    <path d="M-10 -8 L-10 -20 L-3 -12 L3 -12 L10 -20 L10 -8 C14 6 6 16 0 16 C-6 16 -14 6 -10 -8 Z" fill="#8d5fb0" {...line} />
    <circle cx="-4" cy="-2" r="2.6" fill="#ff5ad0" />
    <circle cx="4" cy="-2" r="2.6" fill="#ff5ad0" />
  </g>
);

const Monkey = (p: At) => (
  <Figure {...p}>
    <path d="M14 -18 C38 -20 40 -50 24 -50 C16 -50 18 -40 26 -40" fill="none" {...line} strokeWidth={6} />
    <path d="M-16 0 C-18 -28 -8 -38 0 -38 C8 -38 18 -28 16 0 Z" fill="#7d5a48" {...line} />
    <circle cx="-19" cy="-52" r="7" fill="#e8c19a" {...line} />
    <circle cx="19" cy="-52" r="7" fill="#e8c19a" {...line} />
    <circle cx="0" cy="-52" r="19" fill="#7d5a48" {...line} />
    <ellipse cx="0" cy="-47" rx="12" ry="11" fill="#e8c19a" />
    <path d="M-19 -62 C-8 -72 8 -72 19 -62 L17 -56 C6 -64 -6 -64 -17 -56 Z" fill="#a8321e" {...line} strokeWidth={2} />
    <circle cx="-6" cy="-51" r="2.8" fill={INK} />
    <circle cx="6" cy="-51" r="2.8" fill={INK} />
  </Figure>
);

const Stag = (p: At) => (
  <Figure {...p} shadow={34}>
    <path d="M-20 0 L-18 -34 C-8 -46 22 -42 26 -28 L24 0 L17 0 L14 -20 L-8 -20 L-12 0 Z" fill="#6e7f9c" {...line} />
    <path d="M-22 -34 L-30 -64 C-30 -76 -12 -76 -10 -64 L-6 -40 Z" fill="#6e7f9c" {...line} />
    <path d="M-26 -72 L-42 -98 M-34 -86 L-48 -86 M-16 -72 L-4 -100 M-10 -86 L6 -88" fill="none" stroke={INK} strokeWidth="9" strokeLinecap="round" />
    <path d="M-26 -72 L-42 -98 M-34 -86 L-48 -86 M-16 -72 L-4 -100 M-10 -86 L6 -88" fill="none" stroke="#c8f4ff" strokeWidth="4.5" strokeLinecap="round" />
    <circle cx="-23" cy="-62" r="3" fill="#8ff0ff" />
  </Figure>
);

const Oak = ({ x, y, s = 1, shards = 0, bare }: At & { shards?: number; bare?: boolean }) => (
  <Figure x={x} y={y} s={s} shadow={60}>
    <path d="M-30 0 C-16 -10 -18 -40 -16 -62 L16 -62 C18 -40 16 -10 30 0 Z" fill="#8a5c3a" {...line} />
    {[[-38, -74, 26], [38, -74, 26], [-18, -98, 30], [22, -96, 28], [0, -72, 30], [2, -116, 22]].map(([cx, cy, r]) => (
      <circle key={`${cx},${cy}`} cx={cx} cy={cy} r={r} fill={bare ? '#6a5a8a' : cy! < -90 ? '#8fcf4a' : '#5fa838'} {...line} />
    ))}
    <path d="M-12 0 L-12 -20 C-12 -36 12 -36 12 -20 L12 0 Z" fill="#5a3620" {...line} />
    {['#ffcf5a', '#fff08a', '#ff8a3d', '#ffa8c4', '#a9c4ff'].slice(0, shards).map((c, i) => (
      <path key={c} d="M0 -9 L6 0 L0 9 L-6 0 Z" fill={c} {...line} strokeWidth={1.8} transform={`translate(${(i - (shards - 1) / 2) * 16} -48)`} />
    ))}
  </Figure>
);

const Shard = ({ x, y, color, s = 1 }: At & { color: string }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <circle r="30" fill={color} opacity="0.25" />
    <circle r="19" fill={color} opacity="0.4" />
    <path d="M0 -22 L13 -5 L7 20 L-10 15 L-14 -6 Z" fill={color} {...line} />
    <path d="M0 -22 L1 6 L7 20" fill="none" stroke="#fff" strokeWidth="2" opacity="0.8" />
  </g>
);

const Flame = ({ x, y, s = 1 }: At) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M0 0 C-18 -4 -18 -26 -4 -40 C-4 -28 4 -28 4 -44 C18 -32 20 -8 0 0 Z" fill="#ff8a2a" {...line} strokeWidth={2} />
    <path d="M0 -3 C-8 -6 -7 -18 1 -24 C8 -16 9 -6 0 -3 Z" fill="#ffe04a" />
  </g>
);

const Pine = ({ x, y, s = 1, fill = '#3f7d46' }: At & { fill?: string }) => (
  <Figure x={x} y={y} s={s} shadow={18}>
    <path d="M-20 -6 L-8 -28 L-14 -28 L0 -56 L14 -28 L8 -28 L20 -6 Z" fill={fill} {...line} />
    <rect x="-3" y="-6" width="6" height="7" fill="#5a3620" {...line} strokeWidth={2} />
  </Figure>
);

/** các hạt rải đều, cố định theo chỉ số */
const scatter = (n: number) => Array.from({ length: n }, (_, i) => [(i * 71) % 320, (i * 47) % 160] as const);
const Rain = () => <>{scatter(46).map(([x, y], i) => <path key={i} d={`M${x} ${y} l-5 13`} stroke="#dcebff" strokeWidth="1.6" opacity="0.7" />)}</>;
const Snow = () => <>{scatter(60).map(([x, y], i) => <circle key={i} cx={x} cy={y} r={1.4 + (i % 3)} fill="#fff" opacity="0.85" />)}</>;
const Petals = ({ color = '#ffc6da' }: { color?: string }) => <>{scatter(30).map(([x, y], i) => <ellipse key={i} cx={x} cy={y} rx="4" ry="2.4" fill={color} transform={`rotate(${i * 37} ${x} ${y})`} />)}</>;
const Stars = () => <>{scatter(34).map(([x, y], i) => <circle key={i} cx={x} cy={y * 0.6} r={0.8 + (i % 3) * 0.5} fill="#fff3c0" />)}</>;
const Eclipse = ({ x = 160, y = 44 }) => (
  <g>
    <circle cx={x} cy={y} r="36" fill="#ff9a3c" opacity="0.35" />
    <circle cx={x} cy={y} r="28" fill="#ffd27a" />
    <circle cx={x + 3} cy={y - 2} r="26" fill="#140a26" />
  </g>
);
const Wall = () => (
  <g>
    {Array.from({ length: 12 }, (_, i) => (
      <path key={i} d={`M${i * 28 - 4} 180 v-44 h8 v-10 h12 v10 h8 v44 Z`} fill="#c3b9a0" {...line} />
    ))}
  </g>
);

type Sky = [top: string, bottom: string, ground: string];
const SCENES: Record<ArtId, [Sky, () => ReactNode]> = {
  oak_sun: [['#7fc4f0', '#ffe9b0', '#6fa548'], () => (<><circle cx="262" cy="38" r="24" fill="#ffe27a" /><Pine x={42} y={150} /><Pine x={282} y={148} s={0.8} /><Oak x={160} y={162} shards={5} /><Fox x={86} y={166} s={0.62} /><Hare x={238} y={166} s={0.6} /></>)],
  shatter: [['#1a0f30', '#8a4a7a', '#3d3450'], () => (<><Eclipse x={246} y={40} /><Oak x={138} y={164} /><Shard x={52} y={48} color="#ffcf5a" /><Shard x={226} y={112} color="#ff8a3d" s={0.8} /><Shard x={278} y={92} color="#a9c4ff" s={0.7} /><Shard x={84} y={104} color="#ffa8c4" s={0.6} /></>)],
  ash_wolves: [['#20254a', '#c46a3a', '#4a3a3a'], () => (<><Oak x={262} y={160} s={0.78} /><Wolf x={66} y={164} flip /><Wolf x={126} y={150} s={0.7} flip /><Fox x={204} y={166} s={0.9} flip /></>)],
  ironfang_falls: [['#8a9ad0', '#ffd3a0', '#6f8a48'], () => (<><Pine x={286} y={146} /><Wolf x={104} y={162} s={1.35} eyes="#ffe9a0" coat="#8a84a0" /><path d="M150 164 l14 -14 8 8 10 -10 6 16 Z" fill="#c3ccd9" {...line} /><Fox x={232} y={166} flip /></>)],
  oak_shard: [['#4a5aa0', '#ffc4a0', '#5f9440'], () => (<><Oak x={112} y={166} shards={1} /><Shard x={226} y={76} color="#ffcf5a" s={1.5} /><Fox x={272} y={166} s={0.85} flip /></>)],
  rain_valley: [['#6a7aa8', '#f0b6c8', '#7a9a60'], () => (<><Pine x={50} y={142} fill="#e884a8" /><Pine x={116} y={132} s={0.75} fill="#ffb7d0" /><Pine x={270} y={146} s={1.2} fill="#e884a8" /><Fox x={180} y={164} /><Hare x={226} y={168} s={0.7} /><Petals /><Rain /></>)],
  bat_mother: [['#181430', '#6a5a90', '#4a4a60'], () => (<><circle cx="160" cy="50" r="32" fill="#fff3c0" /><Bat x={160} y={72} s={1.7} /><Bat x={66} y={46} s={0.7} /><Bat x={262} y={60} s={0.8} /><Bat x={96} y={106} s={0.5} /><ellipse cx="160" cy="150" rx="180" ry="26" fill="#c9b8ff" opacity="0.3" /></>)],
  blossom_shard: [['#9ac8f0', '#ffe0ea', '#8fb566'], () => (<><Pine x={46} y={150} fill="#ffb7d0" /><Pine x={276} y={148} fill="#e884a8" /><Shard x={160} y={104} color="#fff08a" s={1.5} /><ellipse cx="160" cy="154" rx="70" ry="12" fill="#ffc6da" /><Petals /></>)],
  bear_oath: [['#f0a060', '#ffe4b0', '#7a9a50'], () => (<><circle cx="160" cy="92" r="40" fill="#ffd45a" opacity="0.8" /><Pine x={36} y={140} /><Bear x={110} y={164} s={1.15} /><Fox x={208} y={166} flip /><Petals /></>)],
  burning_wood: [['#4a1a20', '#ff9a3c', '#6a4020'], () => (<><Pine x={44} y={146} fill="#c4481f" /><Pine x={100} y={136} s={0.8} fill="#f0892a" /><Pine x={228} y={138} s={0.85} fill="#b83a22" /><Pine x={284} y={150} fill="#f0892a" /><Flame x={72} y={154} /><Flame x={164} y={150} s={1.4} /><Flame x={252} y={158} /><Petals color="#ff8a2a" /></>)],
  crow_spares: [['#2a1a30', '#b05a40', '#4a3428'], () => (<><Flame x={40} y={146} /><Flame x={292} y={150} s={0.8} /><Wolf x={104} y={162} s={1.3} crown coat="#24202e" flip /><Hare x={232} y={166} small /><ellipse cx="160" cy="70" rx="170" ry="30" fill="#8b8494" opacity="0.35" /></>)],
  monkey_drops: [['#e08a4a', '#ffe0a0', '#9a6a30'], () => (<><Pine x={286} y={142} fill="#c4481f" /><Monkey x={246} y={150} s={0.9} /><path d="M84 164 c-22 -4 -18 -34 -4 -40 l-4 -8 h16 l-4 8 c16 8 18 38 -4 40 Z" fill="#c99a4a" {...line} /><circle cx="120" cy="160" r="6" fill="#ffd23f" {...line} strokeWidth={2} /><circle cx="134" cy="163" r="5" fill="#ffd23f" {...line} strokeWidth={2} /><Shard x={166} y={110} color="#ff8a3d" s={1.2} /></>)],
  hare_workshop: [['#c87a50', '#ffdcb0', '#8a6a40'], () => (<><path d="M30 152 V84 L84 54 L138 84 V152 Z" fill="#a8764a" {...line} /><path d="M22 90 L84 48 L146 90" fill="none" {...line} strokeWidth={8} /><rect x="66" y="108" width="34" height="44" rx="14" fill="#5a3620" {...line} /><Hare x={182} y={166} s={1.05} /><Hare x={232} y={168} small /><path d="M270 150 q-18 -40 14 -54 M270 150 q20 -30 4 -60" fill="none" stroke="#3fb489" strokeWidth="5" strokeLinecap="round" /></>)],
  broken_dome: [['#1c2448', '#8fa8d8', '#6a7080'], () => (<><Stars /><path d="M72 150 V96 C72 44 140 30 168 44 L154 62 L178 76 L166 96 L196 86 C232 56 252 90 250 108 V150 Z" fill="#aeb4c2" {...line} /><path d="M110 150 v-32 c0 -18 30 -18 30 0 v32 Z" fill="#2c3550" {...line} /><ellipse cx="160" cy="152" rx="180" ry="20" fill="#dbe8ff" opacity="0.4" /></>)],
  ice_stag: [['#12305a', '#bfe4f8', '#dbe8ee'], () => (<><Pine x={44} y={150} fill="#8fb8bd" /><Pine x={286} y={146} fill="#5f8f9c" /><Stag x={162} y={164} s={1.3} /><Snow /></>)],
  torn_page: [['#1a1a3a', '#5a4a70', '#4a3a30'], () => (<><path d="M56 150 L60 62 C96 50 134 54 158 68 C182 54 220 50 258 62 L262 150 C224 140 188 142 160 156 C132 142 94 140 56 150 Z" fill="#f7ecd2" {...line} /><path d="M160 68 V154 M76 80 h62 M76 96 h62 M76 112 h54 M180 80 h58" stroke="#8a6a40" strokeWidth="3" fill="none" /><path d="M164 92 L250 90 L248 136 C220 130 190 134 166 146 L176 128 L166 118 L178 106 Z" fill="#3a2a4a" {...line} /><Stars /></>)],
  owl_read: [['#101838', '#4a5a98', '#3a3450'], () => (<><Stars /><circle cx="258" cy="40" r="20" fill="#eef4ff" /><Owl x={122} y={164} s={1.35} /><path d="M176 158 L182 118 C200 112 218 114 230 122 C242 114 260 112 276 118 L280 158 C262 152 244 154 230 164 C214 154 196 152 176 158 Z" fill="#f7ecd2" {...line} /><path d="M244 128 l26 -2 -2 24 -22 4 8 -12 Z" fill="#3a2a4a" /></>)],
  bear_confess: [['#2a2a40', '#8a6a6a', '#4a4038'], () => (<><path d="M196 164 V76 C196 40 290 40 290 76 V164 Z" fill="#5a3620" {...line} /><path d="M243 52 V164 M196 108 h94" {...line} fill="none" /><g transform="rotate(8 112 164)"><Bear x={112} y={164} s={1.15} /></g><Owl x={46} y={166} s={0.75} /><Fox x={170} y={168} s={0.7} flip /></>)],
  blizzard: [['#3a5a80', '#dfeef8', '#e8f4fb'], () => (<><Pine x={60} y={146} fill="#8fb8bd" /><Pine x={274} y={140} s={0.8} fill="#5f8f9c" /><Fox x={138} y={164} /><Bear x={196} y={166} s={0.8} /><path d="M152 130 v-42" {...line} strokeWidth={5} fill="none" /><Flame x={152} y={92} s={0.6} /><Snow /></>)],
  owl_joins: [['#0c1238', '#6a80c0', '#cfd9e2'], () => (<><Stars /><path d="M40 34 L96 56 L146 30 L204 50 L268 26" stroke="#fff3c0" strokeWidth="1.5" fill="none" /><Owl x={176} y={164} s={1.3} lift={28} /><Fox x={74} y={166} /><Snow /></>)],
  sword_down: [['#20304a', '#b0c4d8', '#dbe8ee'], () => (<><Wolf x={98} y={164} s={1.3} crown coat="#24202e" flip /><Fox x={228} y={166} s={1.05} flip /><path d="M192 162 L156 170" stroke={INK} strokeWidth="9" strokeLinecap="round" /><path d="M192 162 L156 170" stroke="#dfe8ee" strokeWidth="4.5" strokeLinecap="round" /><Snow /></>)],
  cocoon_break: [['#1a1030', '#f7c8a0', '#cfd9e2'], () => (<><path d="M160 6 L150 62 L170 84 L148 118 L164 160" stroke="#fff6c0" strokeWidth="9" fill="none" /><path d="M134 20 C70 30 50 110 92 160 L130 160 L112 124 L134 100 L116 70 Z" fill="#1c1426" {...line} /><path d="M188 20 C252 30 272 110 230 160 L192 160 L210 124 L188 98 L206 68 Z" fill="#1c1426" {...line} /><Wolf x={164} y={158} eyes="#ffe9a0" coat="#8a84a0" crown /></>)],
  eclipse: [['#0a0618', '#5b3380', '#2a1c40'], () => (<><Eclipse />{[34, 106, 214, 286].map((x) => (<g key={x}><path d={`M${x - 24} 150 C${x - 24} 96 ${x + 24} 96 ${x + 24} 150 Z`} fill="#0c0616" {...line} /><circle cx={x - 7} cy="132" r="3" fill="#ff3a22" /><circle cx={x + 7} cy="132" r="3" fill="#ff3a22" /></g>))}</>)],
  four_tribes: [['#140a26', '#9a5a70', '#5a507e'], () => (<><Eclipse y={34} /><Wall /><Bear x={70} y={146} s={0.9} /><Fox x={132} y={150} /><Hare x={188} y={150} s={0.9} /><Owl x={246} y={148} s={0.9} lift={16} /><Wolf x={298} y={164} s={0.6} eyes="#8ff0ff" /></>)],
  light_rays: [['#140a26', '#7f46b4', '#4a3a60'], () => (<>{['#ffcf5a', '#fff08a', '#ff8a3d', '#ffa8c4', '#a9c4ff'].map((c, i) => (<path key={c} d={`M${20 + i * 70} 180 L160 72`} stroke={c} strokeWidth="11" strokeLinecap="round" opacity="0.9" />))}<circle cx="160" cy="72" r="38" fill="#fff6d0" opacity="0.6" /><circle cx="160" cy="72" r="24" fill="#2a1448" {...line} /><path d="M160 48 l-6 20 14 8 -10 20" stroke="#fff6d0" strokeWidth="4" fill="none" /></>)],
  second_dawn: [['#8fc8f0', '#ffd0a0', '#6fa548'], () => (<><circle cx="160" cy="118" r="62" fill="#ffe27a" /><Oak x={160} y={164} shards={5} /><Wolf x={52} y={166} s={0.85} eyes="#ffe9a0" coat="#8a84a0" flip /><Fox x={240} y={168} s={0.72} /><Bear x={284} y={166} s={0.66} /></>)],
};

export function StoryArt({ art }: { art: ArtId }) {
  const [[top, bottom, ground], draw] = SCENES[art];
  return (
    <svg className="storyart" viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" role="presentation" aria-hidden="true">
      <defs>
        <linearGradient id={`sky-${art}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={top} />
          <stop offset="1" stopColor={bottom} />
        </linearGradient>
      </defs>
      <rect width="320" height="180" fill={`url(#sky-${art})`} />
      <path d="M0 132 C60 104 110 138 170 118 C230 100 280 128 320 112 V180 H0 Z" fill={ground} opacity="0.55" />
      <path d="M0 152 C80 138 150 160 220 148 C270 140 300 150 320 146 V180 H0 Z" fill={ground} />
      {draw()}
    </svg>
  );
}
