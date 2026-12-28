import * as THREE from 'three';
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

// ─────────────────────────────────────────────────────────────────────────────
// Iluminación de ambiente y reflejos con un cielo real (HDRI CC0, Poly Haven;
// ver public/hdri/LICENSE.txt). Mejora progresiva: parte con el ambiente de
// estudio (instantáneo) y, cuando el HDRI carga (≈ 220 KB), lo reemplaza. Así
// la pintura, el vidrio, el bronce y el acero reflejan un cielo con nubes y un
// suelo, no las cajas de luz de un estudio.
// ─────────────────────────────────────────────────────────────────────────────

const URL_HDRI = '/hdri/sky-partly-cloudy-512.hdr';

/**
 * @param {THREE.WebGLRenderer} renderer
 * @param {THREE.Scene} scene
 * @param {{ intensity?: number, studio?: number }} [o]
 *   intensity: intensidad con el cielo real; studio: con el ambiente de estudio.
 */
export function setupSkyEnvironment(renderer, scene, { intensity = 0.75, studio = 0.6 } = {}) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  let rt = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = rt.texture;
  scene.environmentIntensity = studio;
  // El sol del HDRI queda del lado de la luz direccional principal
  scene.environmentRotation.set(0, -0.32, 0);
  let disposed = false;
  new HDRLoader()
    .loadAsync(URL_HDRI)
    .then((tex) => {
      if (disposed) return tex.dispose();
      tex.mapping = THREE.EquirectangularReflectionMapping;
      const next = pmrem.fromEquirectangular(tex);
      tex.dispose();
      rt.dispose();
      rt = next;
      scene.environment = rt.texture;
      scene.environmentIntensity = intensity;
    })
    .catch(() => {}); // sin red: se queda el ambiente de estudio
  return {
    dispose() {
      disposed = true;
      rt.dispose();
      pmrem.dispose();
    },
  };
}
