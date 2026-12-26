import * as THREE from 'three';
import { box, cylBetween, cylX, cylY, cylZ, mesh } from '../geometry/util.js';
import { dynamicScreen } from '../geometry/instruments.js';
import { textCanvasTexture } from '../materials.js';

// ─────────────────────────────────────────────────────────────────────────────
// Dispositivos de un sistema de detección y alarma direccionable (NFPA 72),
// modelados con su forma y montaje reales. Todos miran hacia +z salvo que se
// indique otra cosa (se orientan con rotation.y al ubicarlos).
// ─────────────────────────────────────────────────────────────────────────────

const std = (color, roughness = 0.5, metalness = 0.1) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
const MAT = {
  red: std(0xb91c1c, 0.45, 0.15),
  redDark: std(0x7f1d1d, 0.5, 0.1),
  grayCab: std(0xc7ccd1, 0.45, 0.35),
  white: std(0xf4f5f6, 0.55, 0),
  black: std(0x1f2328, 0.6, 0.2),
  battery: std(0x22262b, 0.6, 0.1),
  clear: new THREE.MeshStandardMaterial({ color: 0xdbeafe, roughness: 0.1, metalness: 0, transparent: true, opacity: 0.35 }),
  cableRed: std(0xc81e1e, 0.6, 0),
  pipeRedAbs: std(0xd42020, 0.4, 0),
  duct: std(0xc9ced3, 0.35, 0.8),
};

const label = (lines, w, h, opts = {}) => {
  const tex = textCanvasTexture(lines, { w: 512, h: Math.max(48, Math.round((512 * h) / w)), bg: opts.bg ?? '#ffffff', fg: opts.fg ?? '#111827', font: opts.font ?? 'bold 34px Inter, Arial' });
  return mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex }));
};

const led = (color, r = 0.008) => {
  const l = mesh(new THREE.SphereGeometry(r, 8, 6), new THREE.MeshBasicMaterial({ color: 0x334155 }));
  l.userData.dynamicMaterial = true;
  l.userData.on = new THREE.Color(color);
  return l;
};

/** Enciende/apaga un LED creado con led(); on = true | false | 'blink'. */
export function setDeviceLed(l, on, t) {
  const lit = on === 'blink' ? Math.sin(t * 9) > 0 : !!on;
  l.material.color.copy(lit ? l.userData.on : new THREE.Color(0x334155));
}

/**
 * Central de detección y alarma direccionable: gabinete rojo con puerta,
 * pantalla LCD, LEDs de estado (CA, alarma, supervisión, falla, silenciado),
 * teclas de operación y cerradura. Compatible con drawPanel / setPanelLeds.
 */
export function facp() {
  const g = new THREE.Group();
  g.add(box(0.56, 0.74, 0.16, MAT.red, 0, 0, 0.08));
  g.add(box(0.5, 0.5, 0.01, MAT.redDark, 0, 0.07, 0.162)); // marco de la ventana
  const screen = dynamicScreen(0.32, 0.13, 320, 130);
  screen.position.set(-0.04, 0.17, 0.17);
  screen.userData.dynamicMaterial = true;
  g.add(screen);
  const names = ['CA', 'ALARMA', 'SUPERV.', 'FALLA', 'SILENC.'];
  const colors = ['#22c55e', '#ef4444', '#f59e0b', '#f59e0b', '#f59e0b'];
  const leds = colors.map((c, i) => {
    const l = led(c, 0.009);
    l.position.set(0.17, 0.25 - i * 0.04, 0.172);
    g.add(l);
    const t = label([names[i]], 0.055, 0.016, { bg: '#7f1d1d', fg: '#ffffff', font: 'bold 30px Inter, Arial' });
    t.position.set(0.215, 0.25 - i * 0.04, 0.171);
    g.add(t);
    return l;
  });
  ['RECONOCER', 'SILENCIAR', 'RESTABLECER', 'PRUEBA'].forEach((_, i) => g.add(box(0.07, 0.03, 0.014, MAT.white, -0.165 + i * 0.085, 0.04, 0.172)));
  g.add(box(0.2, 0.09, 0.012, MAT.black, -0.06, -0.06, 0.17)); // teclado
  g.add(cylZ(0.012, 0.02, std(0xd4a017, 0.3, 0.8), 0.22, -0.02, 0.17, 12)); // cerradura
  const t = label(['CENTRAL DE INCENDIO'], 0.34, 0.04, { bg: '#7f1d1d', fg: '#ffffff' });
  t.position.set(0, -0.24, 0.171);
  g.add(t);
  // entrada de canalizaciones por arriba
  [-0.18, -0.06, 0.06, 0.18].forEach((x) => g.add(cylY(0.012, 0.06, std(0x9ca3af, 0.4, 0.8), x, 0.4, 0.06, 10)));
  g.userData.screen = screen;
  g.userData.leds = leds;
  return g;
}

/** Gabinete de baterías con dos baterías selladas de 12 V a la vista (puerta transparente). */
export function batteryCabinet() {
  const g = new THREE.Group();
  // gabinete hueco: fondo, costados, techo y piso; puerta transparente
  g.add(box(0.5, 0.34, 0.01, MAT.red, 0, 0, 0.005));
  [-0.245, 0.245].forEach((x) => g.add(box(0.01, 0.34, 0.2, MAT.red, x, 0, 0.1)));
  [-0.165, 0.165].forEach((y) => g.add(box(0.5, 0.01, 0.2, MAT.red, 0, y, 0.1)));
  g.add(box(0.48, 0.32, 0.004, MAT.clear, 0, 0, 0.2));
  [-0.11, 0.11].forEach((x) => {
    g.add(box(0.18, 0.17, 0.14, MAT.battery, x, -0.05, 0.09));
    g.add(cylY(0.01, 0.02, MAT.red, x - 0.05, 0.045, 0.09, 8));
    g.add(cylY(0.01, 0.02, MAT.black, x + 0.05, 0.045, 0.09, 8));
    const l = label(['12 V'], 0.08, 0.03, { bg: '#22262b', fg: '#f8fafc' });
    l.position.set(x, -0.04, 0.161);
    g.add(l);
  });
  const t = label(['BATERÍAS DE RESPALDO'], 0.3, 0.035, { bg: '#7f1d1d', fg: '#ffffff' });
  t.position.set(0, 0.13, 0.204);
  g.add(t);
  return g;
}

/** Comunicador a central receptora (doble vía: IP y celular). */
export function communicator() {
  const g = new THREE.Group();
  g.add(box(0.24, 0.3, 0.08, MAT.grayCab, 0, 0, 0.04));
  const l = led('#22c55e');
  l.position.set(-0.07, 0.1, 0.082);
  g.add(l);
  const tx = led('#ef4444');
  tx.position.set(-0.03, 0.1, 0.082);
  g.add(tx);
  g.add(cylY(0.006, 0.14, MAT.black, 0.09, 0.22, 0.04, 8)); // antena celular
  const t = label(['COMUNICADOR', 'IP / CELULAR'], 0.18, 0.06);
  t.position.set(0, -0.02, 0.081);
  g.add(t);
  g.userData.leds = [l, tx];
  return g;
}

/** Panel repetidor (anunciador) con pantalla y LEDs, para bomberos en el acceso. */
export function annunciator() {
  const g = new THREE.Group();
  g.add(box(0.34, 0.24, 0.04, MAT.red, 0, 0, 0.02));
  const screen = dynamicScreen(0.24, 0.09, 256, 96);
  screen.position.set(0, 0.04, 0.042);
  screen.userData.dynamicMaterial = true;
  g.add(screen);
  const leds = ['#22c55e', '#ef4444', '#f59e0b', '#f59e0b', '#f59e0b'].map((c, i) => {
    const l = led(c, 0.007);
    l.position.set(-0.1 + i * 0.05, -0.06, 0.043);
    g.add(l);
    return l;
  });
  const t = label(['PANEL REPETIDOR'], 0.2, 0.025, { bg: '#7f1d1d', fg: '#ffffff' });
  t.position.set(0, -0.095, 0.041);
  g.add(t);
  g.userData.screen = screen;
  g.userData.leds = leds;
  return g;
}

/** Pulsador manual de doble acción (rojo, «FUEGO»): tapa abatible y palanca. */
export function pullStation() {
  const g = new THREE.Group();
  g.add(box(0.13, 0.17, 0.06, MAT.red, 0, 0, 0.03));
  g.add(box(0.1, 0.03, 0.025, MAT.white, 0, -0.02, 0.07)); // palanca
  const t = label(['FUEGO'], 0.1, 0.03, { bg: '#b91c1c', fg: '#ffffff' });
  t.position.set(0, 0.05, 0.061);
  g.add(t);
  const t2 = label(['TIRE HACIA ABAJO'], 0.1, 0.016, { bg: '#b91c1c', fg: '#ffffff', font: 'bold 26px Inter, Arial' });
  t2.position.set(0, -0.055, 0.061);
  g.add(t2);
  return g;
}

/** Sirena con luz estroboscópica marcada «FUEGO» (montaje en muro). */
export function fireHornStrobe() {
  const g = new THREE.Group();
  g.add(box(0.13, 0.17, 0.06, MAT.red, 0, 0, 0.03));
  const lens = box(0.09, 0.05, 0.035, new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0, transparent: true, opacity: 0.85 }), 0, 0.045, 0.07);
  lens.userData.dynamicMaterial = true;
  g.add(lens);
  for (let i = 0; i < 3; i++) g.add(box(0.08, 0.008, 0.002, MAT.black, 0, -0.055 + i * 0.016, 0.061));
  const t = label(['FUEGO'], 0.08, 0.022, { bg: '#b91c1c', fg: '#ffffff' });
  t.position.set(0, 0.0, 0.0615);
  g.add(t);
  g.userData.lens = lens;
  return g;
}

/**
 * Módulo direccionable en caja: 'monitor' (contactos de flujo, válvula,
 * panel de liberación), 'control' (relé) o 'isolator' (aislador de cortocircuito).
 */
export function addressableModule(kind) {
  const g = new THREE.Group();
  g.add(box(0.12, 0.12, 0.05, MAT.grayCab, 0, 0, 0.025)); // caja eléctrica
  g.add(box(0.1, 0.1, 0.008, MAT.white, 0, 0, 0.054));
  const l = led(kind === 'isolator' ? '#f59e0b' : kind === 'control' ? '#22c55e' : '#ef4444', 0.006);
  l.position.set(0.03, 0.03, 0.06);
  g.add(l);
  const t = label([kind === 'monitor' ? 'MONITOR' : kind === 'control' ? 'CONTROL' : 'AISLADOR'], 0.08, 0.02);
  t.position.set(0, -0.025, 0.0585);
  g.add(t);
  g.userData.led = l;
  return g;
}

/**
 * Detector de humo de ducto: caja con tapa transparente y tubos de muestreo
 * (entrada perforada a todo el ancho del ducto y retorno corto). Se monta
 * sobre la cara lateral del ducto; el tubo entra por −z.
 */
export function ductDetector(ductW) {
  const g = new THREE.Group();
  g.add(box(0.34, 0.13, 0.1, MAT.grayCab, 0, 0, 0.05));
  g.add(box(0.3, 0.1, 0.01, MAT.clear, 0, 0, 0.105));
  g.add(cylY(0.03, 0.03, MAT.black, -0.05, 0, 0.08, 16)); // cámara
  const l = led('#ef4444');
  l.position.set(0.12, 0.03, 0.111);
  g.add(l);
  const tube1 = cylZ(0.009, ductW + 0.04, std(0x9ca3af, 0.4, 0.7), 0.09, 0, -ductW / 2, 10);
  const tube2 = cylZ(0.009, 0.12, std(0x9ca3af, 0.4, 0.7), -0.11, 0, -0.06, 10);
  g.add(tube1, tube2);
  const t = label(['DETECTOR DE DUCTO'], 0.2, 0.025);
  t.position.set(-0.03, -0.045, 0.111);
  g.add(t);
  g.userData.led = l;
  return g;
}

/** Equipo de detección por aspiración (ventilador + cámara láser), con barra de nivel. */
export function asdUnit() {
  const g = new THREE.Group();
  g.add(box(0.42, 0.3, 0.13, MAT.white, 0, 0, 0.065));
  g.add(box(0.4, 0.06, 0.005, MAT.red, 0, 0.115, 0.131));
  const t = label(['DETECCIÓN POR ASPIRACIÓN'], 0.36, 0.035, { bg: '#b91c1c', fg: '#ffffff' });
  t.position.set(0, 0.115, 0.134);
  g.add(t);
  // barra de nivel de humo (10 segmentos) y umbrales
  const bar = [];
  for (let i = 0; i < 10; i++) {
    const c = i < 4 ? '#22c55e' : i < 6 ? '#f59e0b' : i < 8 ? '#f97316' : '#ef4444';
    const l = led(c, 0.009);
    l.position.set(-0.15 + i * 0.033, 0.03, 0.135);
    g.add(l);
    bar.push(l);
  }
  const th = label(['ALERTA  ACCIÓN  FUEGO 1'], 0.3, 0.025);
  th.position.set(0.02, -0.01, 0.132);
  g.add(th);
  const flow = led('#22c55e', 0.008);
  flow.position.set(-0.17, -0.08, 0.135);
  g.add(flow);
  const ft = label(['FLUJO OK'], 0.08, 0.02);
  ft.position.set(-0.1, -0.08, 0.132);
  g.add(ft);
  g.add(cylY(0.0125, 0.06, MAT.pipeRedAbs, -0.12, 0.18, 0.065, 12)); // entrada de la cañería de muestreo
  g.add(box(0.06, 0.03, 0.04, MAT.black, 0.13, -0.165, 0.065)); // escape
  g.userData.bar = bar;
  g.userData.flow = flow;
  return g;
}

/** Nivel de la barra del equipo de aspiración, 0…1. */
export function setAsdLevel(unit, level, t) {
  unit.userData.bar.forEach((l, i) => setDeviceLed(l, level * 10 > i + 0.2 ? (i >= 6 ? 'blink' : true) : false, t));
  setDeviceLed(unit.userData.flow, true, t);
}

/**
 * Montante de rociadores (sistema existente supervisado): válvula de control
 * OS&Y con interruptor de supervisión (tamper), detector de flujo tipo
 * paleta, manómetro y conexión de prueba del inspector con drenaje.
 * El montante es vertical en (0, 0, 0) y sube hasta `top`.
 */
export function sprinklerRiser(M, top) {
  const g = new THREE.Group();
  const r = 0.055;
  g.add(cylY(r, top, M.redPipe, 0, top / 2, 0, 20));
  // válvula OS&Y (vástago ascendente) en línea con el montante: el bonete,
  // el yugo, el vástago y el volante salen horizontales hacia el pasillo (+z)
  g.add(box(0.16, 0.26, 0.16, M.redPipe, 0, 0.9, 0)); // cuerpo
  g.add(cylY(r * 1.7, 0.03, M.redPipe, 0, 0.75, 0, 20)); // bridas
  g.add(cylY(r * 1.7, 0.03, M.redPipe, 0, 1.05, 0, 20));
  g.add(cylZ(0.05, 0.12, M.redPipe, 0, 0.9, 0.14, 16)); // bonete
  [-0.04, 0.04].forEach((y) => g.add(box(0.02, 0.02, 0.2, M.redPipe, 0, 0.9 + y, 0.3))); // yugo
  g.add(cylZ(0.011, 0.34, M.chrome, 0, 0.9, 0.34, 10)); // vástago (sale al abrir)
  const wheel = mesh(new THREE.TorusGeometry(0.11, 0.012, 8, 24), M.redPipe, 0, 0.9, 0.4); // volante, plano perpendicular al vástago
  for (let k = 0; k < 3; k++) {
    const sp = box(0.2, 0.012, 0.012, M.redPipe, 0, 0, 0);
    sp.rotation.z = (k * Math.PI) / 3;
    wheel.add(sp);
  }
  g.add(wheel);
  const tamper = box(0.07, 0.11, 0.08, std(0xf2c200, 0.45, 0.1), 0.08, 0.98, 0.28); // interruptor de supervisión sobre el yugo
  g.add(tamper);
  // detector de flujo tipo paleta
  const flow = new THREE.Group();
  flow.add(box(0.12, 0.14, 0.09, std(0xc7ccd1, 0.45, 0.35), 0, 0, 0.1));
  flow.add(box(0.1, 0.04, 0.005, std(0xb91c1c, 0.4, 0.1), 0, 0.03, 0.146));
  flow.position.set(0, 1.75, 0);
  g.add(flow);
  // manómetro y prueba del inspector + drenaje
  g.add(cylZ(0.035, 0.02, M.chrome, 0, 2.05, 0.07, 16)); // manómetro
  g.add(cylBetween([0, 1.55, 0], [0.32, 1.55, 0], 0.016, M.redPipe, 10));
  g.add(box(0.06, 0.06, 0.06, M.brass, 0.25, 1.55, 0)); // válvula de prueba
  g.add(cylBetween([0.32, 1.55, 0], [0.32, 0.2, 0], 0.016, M.galv, 10)); // drenaje
  const t = label(['VÁLVULA DE CONTROL', 'ROCIADORES · SUPERVISADA'], 0.3, 0.07, { bg: '#b91c1c', fg: '#ffffff' });
  t.position.set(0, 1.3, 0.06);
  g.add(t);
  g.userData.tamper = tamper;
  g.userData.wheel = wheel;
  return g;
}

/**
 * Cable o canalización como polilínea ortogonal (cilindros + esferas en los
 * quiebres). Devuelve el grupo; `segments` permite marcar un tramo en falla.
 */
export function cableRun(pts, r = 0.012, mat = MAT.cableRed) {
  const g = new THREE.Group();
  const segments = [];
  for (let i = 1; i < pts.length; i++) {
    const s = cylBetween(pts[i - 1], pts[i], r, mat, 6);
    g.add(s);
    segments.push(s);
    if (i < pts.length - 1) g.add(mesh(new THREE.SphereGeometry(r * 1.2, 6, 4), mat, ...pts[i]));
  }
  g.userData.segments = segments;
  return g;
}

/** Cañería de muestreo de aspiración (ABS roja de 25 mm) con orificios marcados. */
export function samplingPipe(pts, holes, M) {
  const g = cableRun(pts, 0.0125, MAT.pipeRedAbs);
  holes.forEach(([x, y, z]) => {
    g.add(cylY(0.016, 0.012, M.white, x, y - 0.018, z, 10)); // etiqueta del orificio
    g.add(cylY(0.004, 0.004, M.black, x, y - 0.026, z, 6));
  });
  const cap = pts[pts.length - 1];
  g.add(cylY(0.016, 0.03, MAT.pipeRedAbs, cap[0], cap[1], cap[2], 10)); // tapa final
  return g;
}

/** Ducto de inyección rectangular a lo largo de un eje, con rejillas. */
export function supplyDuct(from, to, w, h, M) {
  const g = new THREE.Group();
  const dx = to[0] - from[0];
  const dz = to[2] - from[2];
  const len = Math.hypot(dx, dz);
  const alongX = Math.abs(dx) > Math.abs(dz);
  g.add(box(alongX ? len : w, h, alongX ? w : len, MAT.duct, (from[0] + to[0]) / 2, from[1], (from[2] + to[2]) / 2));
  return g;
}

export { MAT as detectionMaterials, cylX };
