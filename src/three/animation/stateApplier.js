import * as THREE from 'three';
import { deriveFlows } from '../hydraulics/simulation.js';
import { SETPOINTS, SPRINKLER } from '../layout.js';

// Traduce el estado de simulación a la escena: agujas, lámparas, HMI, giro de
// ejes, vibración diésel, luces, agua, partículas, spray, fuego, alarmas.
export function createStateApplier(world) {
  const { dyn, effects: fx, M } = world;
  const spinSpeed = { electric: 0, diesel: 0 };
  const shakeBase = new Map();
  dyn.shakers.diesel.forEach((g) => shakeBase.set(g, g.position.clone()));
  let lastHeads = -1;
  const zeroScale = new THREE.Matrix4().makeScale(0, 0, 0);

  const lamp = (mat, on, blink = false, time = 0) => {
    if (!mat) return;
    const lit = on && (!blink || Math.sin(time * 9) > 0);
    mat.emissiveIntensity = lit ? 2.4 : 0.04;
  };

  return function apply(s, time, dt) {
    // Estanque
    if (dyn.tankWater) {
      const lvl = Math.max(0.0001, s.tankLevel);
      dyn.tankWater.scale.y = dyn.tankWater.userData.fullHeight * lvl;
      dyn.tankWater.visible = s.tankLevel > 0.002;
    }

    // Manómetros
    dyn.gauges.forEach((g) => g.obj.userData.setValue(g.source(s)));

    // Giro de ejes y vibración
    const target = {
      electric: s.electric === 'run' ? 32 : 0,
      diesel: s.diesel === 'run' ? 30 : s.diesel === 'crank' ? 7 : 0,
    };
    ['electric', 'diesel'].forEach((k) => {
      spinSpeed[k] += (target[k] - spinSpeed[k]) * Math.min(1, dt * 1.8);
      dyn.spinners[k].forEach((o) => {
        o.rotation.z += spinSpeed[k] * dt;
      });
    });
    const shake = s.diesel === 'crank' ? 0.012 : s.diesel === 'run' ? 0.003 : 0;
    dyn.shakers.diesel.forEach((g) => {
      const b = shakeBase.get(g);
      g.position.set(b.x + (Math.random() - 0.5) * shake, b.y + (Math.random() - 0.5) * shake, b.z);
    });
    if (dyn.jockeyBody) {
      const j = s.jockey === 'run' ? 0.0025 : 0;
      dyn.jockeyBody.rotation.y = (Math.random() - 0.5) * j;
    }

    // Controladores: lámparas y HMI
    const ctrlOn = s.controllers > 0.5;
    const C = dyn.controllers;
    if (C.electric) {
      lamp(C.electric.lamps.power, ctrlOn && s.power);
      lamp(C.electric.lamps.run, s.electric === 'run');
      lamp(C.electric.lamps.alarm, s.electric === 'fault', true, time);
      if (ctrlOn) {
        const st = s.electric === 'fault' ? 'FALLA ENERGIA' : s.electric === 'run' ? 'BOMBA EN MARCHA' : 'AUTO · STANDBY';
        C.electric.screen.userData.draw([`${Math.round(s.pressure)} PSI`, st, `START ${SETPOINTS.electricStart} PSI`], {
          bg: s.electric === 'fault' ? '#3b0a0a' : '#0b1f2a',
          key: `${Math.round(s.pressure)}|${st}`,
        });
      } else C.electric.screen.userData.draw(['', ''], { bg: '#05080b', key: 'off' });
    }
    if (C.diesel) {
      lamp(C.diesel.lamps.power, ctrlOn);
      lamp(C.diesel.lamps.run, s.diesel === 'run' || s.diesel === 'crank', s.diesel === 'crank', time);
      lamp(C.diesel.lamps.alarm, false);
      if (ctrlOn) {
        const st = s.diesel === 'crank' ? 'ARRANQUE BAT 1/2' : s.diesel === 'run' ? 'MOTOR EN MARCHA' : 'AUTO · STANDBY';
        C.diesel.screen.userData.draw([`${Math.round(s.pressure)} PSI`, st, `START ${SETPOINTS.dieselStart} PSI`], { key: `${Math.round(s.pressure)}|${st}` });
      } else C.diesel.screen.userData.draw(['', ''], { bg: '#05080b', key: 'off' });
    }
    if (C.jockey) {
      lamp(C.jockey.lamps.power, ctrlOn && s.power);
      lamp(C.jockey.lamps.run, s.jockey === 'run');
      lamp(C.jockey.lamps.alarm, false);
      if (ctrlOn && s.power) {
        const st = s.jockey === 'run' ? 'RUN' : 'AUTO';
        C.jockey.screen.userData.draw([`${Math.round(s.pressure)} PSI`, st], { key: `${Math.round(s.pressure)}|${st}` });
      } else C.jockey.screen.userData.draw(['', ''], { bg: '#05080b', key: 'off' });
    }

    // Panel de alarma
    if (dyn.facp) {
      const on = s.facp > 0.5;
      lamp(dyn.facp.lamps.power, on);
      lamp(dyn.facp.lamps.alarm, on && s.alarm === 'flow', true, time);
      lamp(dyn.facp.lamps.supervisory, false);
      lamp(dyn.facp.lamps.trouble, on && !s.power, true, time * 0.5);
      if (on) {
        const l1 = s.alarm === 'flow' ? 'ALARMA FLUJO' : 'SISTEMA NORMAL';
        const l2 = s.alarm === 'flow' ? 'Z1 RISER BODEGA' : '';
        const l3 = !s.power ? 'FALLA ENERGIA BOMBA' : s.electric === 'run' || s.diesel === 'run' ? 'BOMBA EN MARCHA' : '';
        dyn.facp.screen.userData.draw([l1, l2, l3], { bg: s.alarm === 'flow' ? '#3b0a0a' : '#0b1f2a', key: `${l1}|${l3}` });
      } else dyn.facp.screen.userData.draw([''], { bg: '#05080b', key: 'off' });
    }
    M.strobe.emissiveIntensity = s.alarm === 'flow' && s.facp > 0.5 && Math.sin(time * 12) > 0.6 ? 6 : 0;
    if (dyn.gong) {
      dyn.gong.rotation.x = s.gong > 0 ? Math.sin(time * 60) * 0.05 : 0;
    }

    // Medidor de caudal
    if (dyn.flowMeterScreen) {
      const q = s.testStreams > 0.02 ? s.flow : 0;
      dyn.flowMeterScreen.userData.draw([`${Math.round(q)} GPM`, 'FLOW'], { key: `${Math.round(q / 10)}` });
    }

    // Iluminación de la sala
    M.roomLight.emissiveIntensity = 1.2 * s.lights;
    if (dyn.roomLight) dyn.roomLight.intensity = 6 * s.lights;

    // Rociadores abiertos: ampollas rotas
    if (dyn.bulbs && s.heads !== lastHeads) {
      lastHeads = s.heads;
      const { mesh, matrices, index } = dyn.bulbs;
      matrices.forEach((m, i) => mesh.setMatrixAt(i, m));
      SPRINKLER.open.slice(0, s.heads).forEach(([x, z]) => {
        const i = index[`${x}|${z}`];
        if (i !== undefined) mesh.setMatrixAt(i, zeroScale);
      });
      mesh.instanceMatrix.needsUpdate = true;
    }

    fx.updateFlow(deriveFlows(s), time);
    fx.updateSprays(s.heads, time);
    fx.updateStreams(s, time);
    fx.updateFire(s.fire, s.smoke, time);
    fx.updateExhaust(s.diesel === 'run' ? 0.6 : s.diesel === 'crank' ? 1 : 0, time);
    fx.updateTruck(s.fdc, time);
  };
}
