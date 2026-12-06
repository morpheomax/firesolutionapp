import { BOOTH, CHILLERS, DH, FENCE, FUEL, GB, PARKING, ROAD, SLOTS, SUBSTATION, TRANSFORMER, TURB } from '../three/hazards/campusLayout.js';

// Plano del campus de data center (vista en planta) con la cámara, personas y
// vehículo en tiempo real. Clic para ir a ese punto. Las posiciones del visor
// llegan en coordenadas locales del slot y se convierten a coordenadas de mundo.
const X0 = -62;
const X1 = 86;
const Z0 = -42;
const Z1 = 50;
const W = 300;
const H = (W * (Z1 - Z0)) / (X1 - X0);
const sx = (x) => ((x - X0) / (X1 - X0)) * W;
const sz = (z) => ((z - Z0) / (Z1 - Z0)) * H;
const rect = (x0, x1, z0, z1) => ({ x: sx(x0), y: sz(z0), width: sx(x1) - sx(x0), height: sz(z1) - sz(z0) });

export default function CampusMap({ slot, cam, agents, onPick }) {
  const o = SLOTS[slot];
  const handle = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = X0 + ((e.clientX - r.left) / r.width) * (X1 - X0);
    const z = Z0 + ((e.clientY - r.top) / r.height) * (Z1 - Z0);
    onPick?.(x - o.x, z - o.z);
  };
  const yaw = cam?.yaw ?? 0;
  const R = ROAD.w / 2;
  const box = (b, fill, stroke = '#cbd5e1') => <rect {...rect(b.x0, b.x1, b.z0, b.z1)} fill={fill} stroke={stroke} strokeWidth={0.6} />;
  const here = { serverHall: [-17.2, -6.8, -7.7, -0.3], genRoom: [33.35, 42.65, -5.15, 1.15], turbine: [TURB.x0, TURB.x1, TURB.z0, TURB.z1] }[slot];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full cursor-crosshair select-none" onClick={handle} role="img" aria-label="Plano del campus">
      <rect x={0} y={0} width={W} height={H} fill="#1e293b" />
      <rect {...rect(FENCE.x0, FENCE.x1, FENCE.z0, FENCE.z1)} fill="#334a33" stroke="#94a3b8" strokeWidth={0.6} strokeDasharray="2 1.5" />
      <rect {...rect(ROAD.x0 - R, ROAD.x1 + R, ROAD.z0 - R, ROAD.z0 + R)} fill="#475569" />
      <rect {...rect(ROAD.x0 - R, ROAD.x1 + R, ROAD.z1 - R, ROAD.z1 + R)} fill="#475569" />
      <rect {...rect(ROAD.x0 - R, ROAD.x0 + R, ROAD.z0, ROAD.z1)} fill="#475569" />
      <rect {...rect(ROAD.x1 - R, ROAD.x1 + R, ROAD.z0, ROAD.z1)} fill="#475569" />
      <rect {...rect(1, 8, ROAD.z1, FENCE.z1)} fill="#475569" />
      {box(PARKING, '#4b5563', 'none')}
      {box(DH, '#0f172a')}
      {box(GB, '#0f172a')}
      {box(TURB, '#0f172a')}
      {box(CHILLERS, '#64748b', 'none')}
      {box(FUEL, '#78716c', 'none')}
      {box(TRANSFORMER, '#4d5d3c', 'none')}
      {box(SUBSTATION, '#57534e', 'none')}
      <rect {...rect(BOOTH.x - 1.3, BOOTH.x + 1.3, BOOTH.z - 1.2, BOOTH.z + 1.2)} fill="#94a3b8" />
      <rect {...rect(...here)} fill="#7f1d1d" stroke="#fca5a5" strokeWidth={0.8} />
      {(agents ?? []).map((a, i) => (
        <circle key={i} cx={sx(a.x + o.x)} cy={sz(a.z + o.z)} r={a.k === 'car' ? 2.4 : 1.6} fill={a.k === 'car' ? '#f8fafc' : '#a3e635'} stroke="#0f172a" strokeWidth={0.4} />
      ))}
      {cam && (
        <g transform={`translate(${sx(cam.x + o.x)} ${sz(cam.z + o.z)}) rotate(${(Math.atan2(Math.cos(yaw), Math.sin(yaw)) * 180) / Math.PI + 90})`}>
          <path d="M0,-7 L4.5,4 L0,2 L-4.5,4 Z" fill="#f8fafc" stroke="#0ea5e9" strokeWidth={1} />
          <path d="M0,0 L-14,-22 A26,26 0 0 1 14,-22 Z" fill="#38bdf8" opacity={0.18} />
        </g>
      )}
    </svg>
  );
}
