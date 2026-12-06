import { ACCESS, ASSEMBLY, BUILDING, COURT, DOCKS, FDC, FENCE, HYDRANTS, LOOP, PARKING, PIV, RACKS, RISER, ROAD, ROOM, TANK } from '../three/layout.js';

// Plano del sitio (vista en planta) con la posición de la cámara, vehículos y
// personas en tiempo real. Clic en el plano para ir a ese punto.
const X0 = -32;
const X1 = 68;
const Z0 = -36;
const Z1 = 28;
const W = 300;
const H = (W * (Z1 - Z0)) / (X1 - X0);
const sx = (x) => ((x - X0) / (X1 - X0)) * W;
const sz = (z) => ((z - Z0) / (Z1 - Z0)) * H;
const rect = (x0, x1, z0, z1) => ({ x: sx(x0), y: sz(z0), width: sx(x1) - sx(x0), height: sz(z1) - sz(z0) });

const AGENT_STYLE = {
  truck: { r: 3.2, fill: '#f97316' },
  car: { r: 2.2, fill: '#94a3b8' },
  forklift: { r: 2.4, fill: '#facc15' },
  person: { r: 1.6, fill: '#a3e635' },
  crew: { r: 1.8, fill: '#fb923c' },
};

export default function SiteMap({ cam, agents, onPick, evacuating }) {
  const xEnd = RACKS.x0 + RACKS.bays * RACKS.bay;
  const handle = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = X0 + ((e.clientX - r.left) / r.width) * (X1 - X0);
    const z = Z0 + ((e.clientY - r.top) / r.height) * (Z1 - Z0);
    onPick?.(x, z);
  };
  const yaw = cam?.yaw ?? 0;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full cursor-crosshair select-none" onClick={handle} role="img" aria-label="Plano del sitio">
      <rect x={0} y={0} width={W} height={H} fill="#1e293b" />
      <rect {...rect(FENCE.x0, FENCE.x1, FENCE.z0, FENCE.z1)} fill="#334a33" stroke="#94a3b8" strokeWidth={0.6} strokeDasharray="2 1.5" />
      <rect {...rect(X0, X1, ROAD.z - ROAD.width / 2, ROAD.z + ROAD.width / 2)} fill="#475569" />
      <rect {...rect(ACCESS.x - 3, ACCESS.x + 3, ACCESS.z0, ACCESS.z1)} fill="#475569" />
      <rect {...rect(COURT.x0, COURT.x1, COURT.z0, COURT.z1)} fill="#4b5563" />
      <rect {...rect(PARKING.x0, PARKING.x1, PARKING.z0, PARKING.z1)} fill="#4b5563" />
      {/* red enterrada */}
      <rect {...rect(LOOP.x0, LOOP.x1, LOOP.z0, LOOP.z1)} fill="none" stroke="#38bdf8" strokeWidth={1.1} strokeDasharray="3 2" />
      <polyline points={`${sx(6.2)},${sz(0)} ${sx(LOOP.x0)},${sz(0)}`} stroke="#38bdf8" strokeWidth={1.1} strokeDasharray="3 2" fill="none" />
      <polyline points={`${sx(LOOP.x0)},${sz(RISER.z)} ${sx(RISER.x)},${sz(RISER.z)}`} stroke="#38bdf8" strokeWidth={1.1} strokeDasharray="3 2" fill="none" />
      {/* edificios */}
      <circle cx={sx(TANK.x)} cy={sz(TANK.z)} r={(TANK.R / (X1 - X0)) * W} fill="#64748b" stroke="#cbd5e1" strokeWidth={0.6} />
      <rect {...rect(ROOM.x0, ROOM.x1, ROOM.z0, ROOM.z1)} fill="#7f1d1d" stroke="#fca5a5" strokeWidth={0.6} />
      <rect {...rect(BUILDING.x0, BUILDING.x1, BUILDING.z0, BUILDING.z1)} fill="#0f172a" stroke="#cbd5e1" strokeWidth={0.6} />
      {RACKS.rows.map((z) => (
        <rect key={z} {...rect(RACKS.x0, xEnd, z - 1.15, z + 1.15)} fill="#1d4ed8" opacity={0.65} />
      ))}
      {DOCKS.map((x) => (
        <rect key={x} {...rect(x - 1.5, x + 1.5, BUILDING.z0 - 0.4, BUILDING.z0 + 0.2)} fill="#facc15" />
      ))}
      {HYDRANTS.map((h) => (
        <circle key={`${h.x}${h.z}`} cx={sx(h.x)} cy={sz(h.z)} r={2.2} fill="#ef4444" />
      ))}
      <circle cx={sx(PIV.x)} cy={sz(PIV.z)} r={1.8} fill="#22c55e" />
      <circle cx={sx(FDC.x)} cy={sz(FDC.z)} r={1.8} fill="#f59e0b" />
      <circle cx={sx(RISER.x)} cy={sz(RISER.z)} r={1.8} fill="#ef4444" stroke="#fff" strokeWidth={0.4} />
      <circle cx={sx(ASSEMBLY.x)} cy={sz(ASSEMBLY.z)} r={4} fill={evacuating ? '#22c55e' : 'none'} stroke="#22c55e" strokeWidth={0.8} opacity={evacuating ? 0.8 : 0.7} />
      {(agents ?? []).map((a, i) => {
        const st = AGENT_STYLE[a.k] ?? AGENT_STYLE.person;
        return <circle key={i} cx={sx(a.x)} cy={sz(a.z)} r={st.r} fill={st.fill} stroke="#0f172a" strokeWidth={0.4} />;
      })}
      {cam && (
        <g transform={`translate(${sx(cam.x)} ${sz(cam.z)}) rotate(${(Math.atan2(Math.cos(yaw), Math.sin(yaw)) * 180) / Math.PI + 90})`}>
          <path d="M0,-7 L4.5,4 L0,2 L-4.5,4 Z" fill="#f8fafc" stroke="#0ea5e9" strokeWidth={1} />
          <path d="M0,0 L-14,-22 A26,26 0 0 1 14,-22 Z" fill="#38bdf8" opacity={0.18} />
        </g>
      )}
    </svg>
  );
}
