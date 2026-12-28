import * as THREE from 'three';
import { instanced } from '../geometry/fittings.js';
import { box, cylY } from '../geometry/util.js';
import { ROOM, Y } from '../layout.js';
import { scaleUV, textCanvasTexture } from '../materials.js';

// Caseta de bombas: muros de bloque (oeste y sur completos; norte y este en
// corte de sección con antepecho + vidrio), louvers de aire de combustión,
// puerta, iluminación, calefactor (≥ 4,4 °C, NFPA 20) y techo removible.
export function buildPumpHouse(ctx) {
  const { M } = ctx;
  const g = ctx.part('pumpHouse');
  const { x0, x1, z0, z1, H, wallT } = ROOM;
  const L = x1 - x0;
  const W = z1 - z0;
  const yb = Y.slab;
  const wall = (w, h, d, x, y, z) => {
    const geo = scaleUV(new THREE.BoxGeometry(w, h, d), Math.max(w, d) / 0.8, h / 0.4);
    const m = new THREE.Mesh(geo, M.block);
    m.position.set(x, y, z);
    return m;
  };
  // muro oeste (con pasada de succión) y muro sur (con louvers y puerta)
  g.add(wall(wallT, H, W, x0, yb + H / 2, 0));
  // muro sur con vano de puerta (x −6,1 … −4,3)
  const dA = -6.1;
  const dB = -4.3;
  const DH = 2.25;
  g.add(wall(dA - x0, H, wallT, (x0 + dA) / 2, yb + H / 2, z0));
  g.add(wall(x1 - dB, H, wallT, (dB + x1) / 2, yb + H / 2, z0));
  g.add(wall(dB - dA, H - DH, wallT, (dA + dB) / 2, yb + DH + (H - DH) / 2, z0));
  // antepechos en corte (norte / este)
  const sill = 1.0;
  g.add(wall(L, sill, wallT, 0, yb + sill / 2, z1));
  g.add(wall(wallT, sill, W, x1, yb + sill / 2, 0));
  const glassN = box(L, H - sill, 0.04, M.glass, 0, yb + sill + (H - sill) / 2, z1);
  const glassE = box(0.04, H - sill, W, M.glass, x1, yb + sill + (H - sill) / 2, 0);
  glassN.userData.noPick = true;
  glassE.userData.noPick = true;
  g.add(glassN, glassE);
  // marcos estructurales (pilares en esquinas y viga perimetral)
  const cols = [
    [x0, z0],
    [x1, z0],
    [x0, z1],
    [x1, z1],
    [0, z1],
    [x1, 0],
  ].map(([x, z]) => new THREE.Matrix4().makeTranslation(x, yb + H / 2, z));
  g.add(instanced(new THREE.BoxGeometry(0.3, H, 0.3), M.concrete, cols));
  g.add(box(L + 0.3, 0.3, 0.3, M.concrete, 0, yb + H - 0.15, z1));
  g.add(box(0.3, 0.3, W + 0.3, M.concrete, x1, yb + H - 0.15, 0));

  // louvers: aire de combustión diésel (sur) y salida (oeste)
  const louver = (cx, cy, cz, axis) => {
    const lg = new THREE.Group();
    const w = 1.4;
    const h = 1.1;
    const frame = axis === 'z' ? box(w, h, 0.26, M.galv) : box(0.26, h, w, M.galv);
    lg.add(frame);
    for (let i = 0; i < 7; i++) {
      const s = axis === 'z' ? box(w - 0.08, 0.05, 0.3, M.lightGray) : box(0.3, 0.05, w - 0.08, M.lightGray);
      s.position.y = -h / 2 + 0.12 + i * 0.14;
      if (axis === 'z') s.rotation.x = 0.6;
      else s.rotation.z = 0.6;
      lg.add(s);
    }
    lg.position.set(cx, cy, cz);
    return lg;
  };
  g.add(louver(-2.0, yb + 2.6, z0, 'z'));
  g.add(louver(-0.2, yb + 2.6, z0, 'z'));
  g.add(louver(x0, yb + 2.7, -3.0, 'x'));
  // puerta doble de acero (RF) en muro sur
  // puerta doble de acero (RF) en muro sur: abre hacia afuera al acercarse alguien
  const pdoor = new THREE.Group();
  pdoor.position.set(0, yb, z0 - wallT / 2 - 0.03);
  const leafL = new THREE.Group();
  leafL.position.x = dA;
  leafL.add(box(0.9, DH - 0.05, 0.05, M.lightGray, 0.45, (DH - 0.05) / 2, 0));
  leafL.add(box(0.12, 0.04, 0.06, M.darkGray, 0.78, 1.05, -0.05));
  const leafR = new THREE.Group();
  leafR.position.x = dB;
  leafR.add(box(0.9, DH - 0.05, 0.05, M.lightGray, -0.45, (DH - 0.05) / 2, 0));
  leafR.add(box(0.12, 0.04, 0.06, M.darkGray, -0.78, 1.05, -0.05));
  pdoor.add(leafL, leafR);
  pdoor.add(box(dB - dA + 0.16, 0.08, 0.1, M.darkGray, (dA + dB) / 2, DH + 0.02, 0));
  g.add(pdoor);
  ctx.dyn.doors.push({
    id: 'pumpHouse',
    kind: 'swing',
    x: (dA + dB) / 2,
    z: z0,
    r: 2.4,
    apply: (o) => {
      leafL.rotation.y = o * 1.6;
      leafR.rotation.y = -o * 1.6;
    },
  });
  // letrero (sin marcas)
  const signTex = textCanvasTexture(['SALA DE BOMBAS', 'CONTRA INCENDIO'], { w: 512, h: 160, bg: '#b91c1c', fg: '#ffffff', font: 'bold 52px Arial' });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.5), new THREE.MeshStandardMaterial({ map: signTex, color: signTex ? 0xffffff : 0xb91c1c }));
  sign.position.set(-5.2, yb + 2.65, z0 - 0.13);
  sign.rotation.y = Math.PI;
  g.add(sign);
  // luminarias LED (se apagan con falla de red; quedan luces de emergencia)
  [-3.2, 3.2].forEach((x) => {
    g.add(box(1.3, 0.08, 0.25, M.lightGray, x, yb + H - 0.35, 0));
    const lens = box(1.24, 0.02, 0.2, M.roomLight, x, yb + H - 0.4, 0);
    g.add(lens);
  });
  const emergency = box(0.35, 0.15, 0.1, M.white, -4.5, yb + 2.5, z0 + 0.15);
  g.add(emergency);
  // calefactor unitario
  g.add(box(0.6, 0.45, 0.35, M.lightGray, x0 + 0.35, yb + 3.2, 2.5));
  // extintor junto a la puerta
  g.add(cylY(0.08, 0.55, M.red, -4.0, yb + 0.9, z0 + 0.25, 16));
  // techo (removible)
  const roof = box(L + 0.5, 0.18, W + 0.5, M.roof, 0, yb + H + 0.09, 0);
  roof.userData.isToggleRoof = true;
  g.add(roof);

  const light = new THREE.PointLight(0xfff4dd, 6, 16, 1.6);
  light.position.set(0, yb + H - 0.6, 0);
  ctx.env.add(light);
  ctx.dyn.roomLight = light;
}
