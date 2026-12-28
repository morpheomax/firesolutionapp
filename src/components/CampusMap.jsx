import { BOOTH, CHILLERS, DATA_SITE, DH, FENCE, FUEL, GB, KITCHEN_SITE, PARKING, ROAD, SLOTS, SUBSTATION, TANK_SITE, TOWER_SITE, COLD_SITE, YARD_SITE, TRANSFORMER, TURB } from '../three/hazards/campusLayout.js';

// Plano del sitio (vista en planta) con la cámara, personas y vehículo en
// tiempo real. Clic para ir a ese punto. Las posiciones del visor llegan en
// coordenadas locales del slot y se convierten a coordenadas de mundo.
//  · serverHall → sitio compacto del edificio de datos (FK-5-1-12, HFC-227ea)
//  · elecRoom, turbine → campus de energía y servicios (CO₂, agua nebulizada)
const CAMPUS_BOUNDS = { x0: -62, x1: 86, z0: -42, z1: 50 };
const W = 300;

export default function CampusMap({ slot, cam, agents, onPick }) {
  const o = SLOTS[slot];
  const compact = slot === 'serverHall';
  const kitchen = slot === 'kitchen';
  const tanks = slot === 'tankFarm';
  const tower = slot === 'tower';
  const cold = slot === 'coldStore';
  const yard = slot === 'transformerYard';
  const bb = cold ? COLD_SITE.map : yard ? YARD_SITE.map : tower ? TOWER_SITE.map : tanks ? TANK_SITE.map : kitchen ? KITCHEN_SITE.map : compact ? DATA_SITE.map : CAMPUS_BOUNDS;
  const H = (W * (bb.z1 - bb.z0)) / (bb.x1 - bb.x0);
  const sx = (x) => ((x - bb.x0) / (bb.x1 - bb.x0)) * W;
  const sz = (z) => ((z - bb.z0) / (bb.z1 - bb.z0)) * H;
  const rect = (x0, x1, z0, z1) => ({ x: sx(x0), y: sz(z0), width: sx(x1) - sx(x0), height: sz(z1) - sz(z0) });
  const handle = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = bb.x0 + ((e.clientX - r.left) / r.width) * (bb.x1 - bb.x0);
    const z = bb.z0 + ((e.clientY - r.top) / r.height) * (bb.z1 - bb.z0);
    onPick?.(x - o.x, z - o.z);
  };
  const yaw = cam?.yaw ?? 0;
  const box = (b, fill, stroke = '#cbd5e1') => <rect {...rect(b.x0, b.x1, b.z0, b.z1)} fill={fill} stroke={stroke} strokeWidth={0.6} />;
  const road = (R) => {
    const r = R.w / 2;
    return (
      <>
        <rect {...rect(R.x0 - r, R.x1 + r, R.z0 - r, R.z0 + r)} fill="#475569" />
        <rect {...rect(R.x0 - r, R.x1 + r, R.z1 - r, R.z1 + r)} fill="#475569" />
        <rect {...rect(R.x0 - r, R.x0 + r, R.z0, R.z1)} fill="#475569" />
        <rect {...rect(R.x1 - r, R.x1 + r, R.z0, R.z1)} fill="#475569" />
      </>
    );
  };
  const here = { serverHall: [-17.2, -6.8, -7.7, -0.3], elecRoom: [33.35, 42.65, -5.15, 1.15], turbine: [TURB.x0, TURB.x1, TURB.z0, TURB.z1], kitchen: [0, 8, -6, 6], tankFarm: [-13, 13, -13, 13], tower: [-12, 12, -8, 8], coldStore: [-15, 15, -10, 10], transformerYard: [-7.5, -1.5, -5, 0] }[slot];

  let site;
  if (cold) {
    const S = COLD_SITE;
    site = (
      <>
        <rect {...rect(S.map.x0, S.map.x1, S.map.z0, S.map.z1)} fill="#334a33" />
        <rect {...rect(S.road.x - S.road.w / 2, S.road.x + S.road.w / 2, S.map.z0, S.map.z1)} fill="#475569" />
        {box(S.yard, '#4b5563', 'none')}
        {box(S.building, '#0f172a')}
        {box(S.valveRoom, '#7f1d1d')}
        {box(S.canopy, '#1e293b')}
        <circle cx={sx(S.hydrant[0])} cy={sz(S.hydrant[1])} r={0.9} fill="#dc2626" stroke="#f8fafc" strokeWidth={0.3} />
        <circle cx={sx(S.assembly[0])} cy={sz(S.assembly[1])} r={1.6} fill="#16a34a" stroke="#f8fafc" strokeWidth={0.4} />
      </>
    );
  } else if (yard) {
    const S = YARD_SITE;
    const tr = (q) => box({ x0: q.x - 2.1, x1: q.x + 2.1, z0: q.z - 1.3, z1: q.z + 1.3 }, '#0f172a');
    site = (
      <>
        <rect {...rect(S.map.x0, S.map.x1, S.map.z0, S.map.z1)} fill="#334a33" />
        <rect {...rect(S.road.x0, S.road.x1, S.road.z - S.road.w / 2, S.road.z + S.road.w / 2)} fill="#475569" />
        <rect {...rect(S.fence.x0, S.fence.x1, S.fence.z0, S.fence.z1)} fill="#57534e" stroke="#cbd5e1" strokeWidth={0.5} strokeDasharray="2 1.5" />
        {tr(S.t1)}
        {tr(S.t2)}
        <rect {...rect(S.firewall.x - 0.2, S.firewall.x + 0.2, S.firewall.z0, S.firewall.z1)} fill="#cbd5e1" />
        {box(S.valveHouse, '#7f1d1d')}
        {box(S.control, '#0f172a')}
        <circle cx={sx(S.hydrant[0])} cy={sz(S.hydrant[1])} r={0.9} fill="#dc2626" stroke="#f8fafc" strokeWidth={0.3} />
        <circle cx={sx(S.assembly[0])} cy={sz(S.assembly[1])} r={1.6} fill="#16a34a" stroke="#f8fafc" strokeWidth={0.4} />
      </>
    );
  } else if (tower) {
    const S = TOWER_SITE;
    site = (
      <>
        <rect {...rect(S.map.x0, S.map.x1, S.map.z0, S.map.z1)} fill="#334a33" />
        <rect {...rect(S.street.x0, S.street.x1, S.map.z0, S.map.z1)} fill="#475569" />
        <rect {...rect(S.sidewalk.x0, S.sidewalk.x1, S.map.z0, S.map.z1)} fill="#94a3b8" />
        {box(S.building, '#0f172a')}
        {box(S.stair, '#7f1d1d')}
        <circle cx={sx(S.hydrant[0])} cy={sz(S.hydrant[1])} r={0.9} fill="#dc2626" stroke="#f8fafc" strokeWidth={0.3} />
        <circle cx={sx(S.assembly[0])} cy={sz(S.assembly[1])} r={1.6} fill="#16a34a" stroke="#f8fafc" strokeWidth={0.4} />
      </>
    );
  } else if (tanks) {
    const S = TANK_SITE;
    const F = S.fence;
    site = (
      <>
        <rect {...rect(S.map.x0, S.map.x1, S.map.z0, S.map.z1)} fill="#334a33" />
        <rect {...rect(F.x0, F.x1, F.z0, F.z1)} fill="#57534e" stroke="#cbd5e1" strokeWidth={0.5} />
        {road(S.road)}
        {box(S.dike, '#44403c')}
        <circle cx={sx(S.tank.x)} cy={sz(S.tank.z)} r={sx(S.tank.r) - sx(0)} fill="#0f172a" stroke="#cbd5e1" strokeWidth={0.6} />
        {box(S.foamHouse, '#7f1d1d')}
        {box(S.control, '#0f172a')}
        <circle cx={sx(S.assembly.x)} cy={sz(S.assembly.z)} r={1.6} fill="#16a34a" stroke="#f8fafc" strokeWidth={0.4} />
      </>
    );
  } else if (kitchen) {
    const S = KITCHEN_SITE;
    site = (
      <>
        <rect {...rect(S.map.x0, S.map.x1, S.map.z0, S.map.z1)} fill="#334a33" />
        <rect {...rect(S.street.x0, S.street.x1, S.street.z - S.street.w / 2, S.street.z + S.street.w / 2)} fill="#475569" />
        <rect {...rect(S.street.x0, S.street.x1, S.sidewalk.z0, S.sidewalk.z1)} fill="#94a3b8" />
        {box(S.parking, '#4b5563', 'none')}
        {box(S.building, '#0f172a')}
        <rect {...rect(S.building.x0, 0, S.building.z0, S.building.z1)} fill="#172554" />
        <circle cx={sx(S.assembly.x)} cy={sz(S.assembly.z)} r={1.4} fill="#16a34a" stroke="#f8fafc" strokeWidth={0.4} />
      </>
    );
  } else if (compact) {
    const S = DATA_SITE;
    const gx = S.fence.gate;
    site = (
      <>
        <rect {...rect(S.fence.x0, S.fence.x1, S.fence.z0, S.fence.z1)} fill="#334a33" stroke="#94a3b8" strokeWidth={0.6} strokeDasharray="2 1.5" />
        {road(S.road)}
        <rect {...rect(gx[0], gx[1], S.road.z1, S.fence.z1)} fill="#475569" />
        {box(S.parking, '#4b5563', 'none')}
        {box(S.building, '#0f172a')}
        <rect {...rect(-22, -11, -14, -9.6)} fill="#1e293b" />
        <rect {...rect(-22, -13, 1.2, 8)} fill="#172554" />
        <rect {...rect(S.booth.x - 1.3, S.booth.x + 1.3, S.booth.z - 1.2, S.booth.z + 1.2)} fill="#94a3b8" />
        <circle cx={sx(S.assembly.x)} cy={sz(S.assembly.z)} r={2.2} fill="#16a34a" stroke="#f8fafc" strokeWidth={0.5} />
      </>
    );
  } else {
    site = (
      <>
        <rect {...rect(FENCE.x0, FENCE.x1, FENCE.z0, FENCE.z1)} fill="#334a33" stroke="#94a3b8" strokeWidth={0.6} strokeDasharray="2 1.5" />
        {road(ROAD)}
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
      </>
    );
  }

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="block cursor-crosshair select-none" onClick={handle} role="img" aria-label={tanks ? 'Plano del patio de estanques' : kitchen ? 'Plano del restaurante' : compact ? 'Plano del edificio de datos' : 'Plano del campus'}>
      <rect x={0} y={0} width={W} height={H} fill="#1e293b" />
      {site}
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
