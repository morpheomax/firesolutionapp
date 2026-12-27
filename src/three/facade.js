import * as THREE from 'three';

// ─────────────────────────────────────────────────────────────────────────────
// Terminaciones de fachada para muros exteriores de naves y edificios técnicos
// (paneles prefabricados de hormigón): zócalo oscuro, juntas verticales entre
// paneles, coronación metálica (forro de parapeto) y bajadas de aguas lluvia.
// Todo instanciado por material para que no pese.
//
// Un muro se describe por su cara exterior: de `a` a `b` (planta x, z), altura
// `h`, normal exterior `n` ([nx, nz], unitaria) y tramos sin zócalo/juntas
// (`gaps`, en metros desde `a`: puertas y portones).
// ─────────────────────────────────────────────────────────────────────────────

let MATS;
function mats() {
  MATS ??= {
    plinth: new THREE.MeshStandardMaterial({ color: 0x6b7178, roughness: 0.85, metalness: 0, userData: { finish: false } }),
    joint: new THREE.MeshStandardMaterial({ color: 0x9aa1a8, roughness: 0.9, metalness: 0, userData: { finish: false } }),
    coping: new THREE.MeshStandardMaterial({ color: 0xc3c9ce, roughness: 0.4, metalness: 0.7 }),
    pipe: new THREE.MeshStandardMaterial({ color: 0x8c949b, roughness: 0.45, metalness: 0.6 }),
    lamp: new THREE.MeshStandardMaterial({ color: 0x30353a, roughness: 0.5, metalness: 0.5 }),
    lens: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3, emissive: 0xfff2d8, emissiveIntensity: 0.4, userData: { finish: false } }),
  };
  return MATS;
}

const UNIT = new THREE.BoxGeometry(1, 1, 1);

/**
 * @param {(o: THREE.Object3D, opt?: object) => any} add
 * @param {{ a: [number, number], b: [number, number], h: number, n: [number, number],
 *   gaps?: [number, number][], panel?: number, downpipes?: number[], lamps?: number[], t?: number }[]} walls
 *   t: espesor del muro hacia adentro desde la cara exterior (para la coronación)
 */
export function addFacadeDetails(add, walls) {
  const M = mats();
  const lists = { plinth: [], joint: [], coping: [], pipe: [], lamp: [], lens: [] };
  const push = (k, pos, rotY, sx, sy, sz) => lists[k].push(new THREE.Matrix4().compose(pos, new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rotY), new THREE.Vector3(sx, sy, sz)));
  walls.forEach((w) => {
    const ax = new THREE.Vector2(w.b[0] - w.a[0], w.b[1] - w.a[1]);
    const L = ax.length();
    ax.normalize();
    const rotY = Math.atan2(-ax.y, ax.x); // eje local X a lo largo del muro
    const n = new THREE.Vector2(w.n[0], w.n[1]);
    const at = (s, off) => new THREE.Vector3(w.a[0] + ax.x * s + n.x * off, 0, w.a[1] + ax.y * s + n.y * off);
    const gaps = w.gaps ?? [];
    const inGap = (s) => gaps.some(([g0, g1]) => s > g0 - 0.05 && s < g1 + 0.05);
    // tramos continuos (entre vanos) para zócalo
    const cuts = [0, ...gaps.flat(), L].sort((p, q) => p - q);
    for (let i = 0; i < cuts.length - 1; i += 2) {
      const s0 = cuts[i];
      const s1 = cuts[i + 1];
      if (s1 - s0 < 0.05) continue;
      const p = at((s0 + s1) / 2, 0.012);
      p.y = 0.25;
      push('plinth', p, rotY, s1 - s0, 0.5, 0.025);
    }
    // juntas entre paneles
    const panel = w.panel ?? 3;
    for (let s = panel; s < L - 0.2; s += panel) {
      if (inGap(s)) continue;
      const p = at(s, 0.006);
      p.y = (0.5 + w.h) / 2;
      push('joint', p, rotY, 0.022, w.h - 0.5, 0.014);
    }
    // coronación metálica (forro de parapeto) que sobresale 3 cm
    const t = w.t ?? 0.25;
    const pc = at(L / 2, 0.03 - t / 2);
    pc.y = w.h + 0.05;
    push('coping', pc, rotY, L + 0.06, 0.1, t + 0.06);
    // bajadas de aguas lluvia (Ø 110 mm) con abrazaderas
    (w.downpipes ?? []).forEach((s) => {
      const p = at(s, 0.09);
      p.y = w.h / 2;
      push('pipe', p, rotY, 0.11, w.h, 0.11);
      for (let y = 1; y < w.h; y += 1.8) {
        const c = at(s, 0.05);
        c.y = y;
        push('pipe', c, rotY, 0.16, 0.03, 0.09);
      }
    });
    // apliques LED de muro (sobre accesos y en esquinas)
    (w.lamps ?? []).forEach(([s, y]) => {
      const p = at(s, 0.08);
      p.y = y;
      push('lamp', p, rotY, 0.32, 0.16, 0.16);
      const q = at(s, 0.1);
      q.y = y - 0.085;
      push('lens', q, rotY, 0.26, 0.012, 0.12);
    });
  });
  Object.entries(lists).forEach(([k, arr]) => {
    if (!arr.length) return;
    const im = new THREE.InstancedMesh(k === 'pipe' ? new THREE.CylinderGeometry(0.5, 0.5, 1, 12) : UNIT, M[k], arr.length);
    arr.forEach((m, i) => im.setMatrixAt(i, m));
    im.computeBoundingSphere();
    im.castShadow = k !== 'lens' && k !== 'joint';
    im.receiveShadow = true;
    im.userData.noPick = true;
    add(im);
  });
}
