// ─────────────────────────────────────────────────────────────────────────────
// Acabados reales de los equipos, sin descargar texturas: un ruido 3D en el
// shader (coordenadas de mundo, así la escala es la misma en una válvula de 1"
// y en un estanque de 10 m) modula la rugosidad y el relieve de la superficie.
//
//   paint     pintura de esmalte/epóxica sobre metal: dieléctrica (metalness 0),
//             piel de naranja muy fina y brillo con leves variaciones.
//   steel     acero, galvanizado, inoxidable, cromo: rayado fino + manchas suaves.
//   brass     bronce/latón/cobre: pátina irregular (zonas más opacas y oscuras).
//   castIron  fierro fundido/dúctil: grano de arena de la fundición.
//
// La clase se deduce del color y la metalicidad de cada material; un material
// puede fijarla con userData.finish = 'paint' | … o excluirse con false.
// ─────────────────────────────────────────────────────────────────────────────

const KINDS = {
  //          frecuencia (1/m), relieve, variación de rugosidad, oscurecer
  // relieve en metros (exagerado respecto del real para que se lea en pantalla)
  paint: { freq: 340, bump: 0.00012, rough: 0.16, dark: 0.0, mottle: 6 },
  steel: { freq: 520, bump: 0.00006, rough: 0.35, dark: 0.04, mottle: 9 },
  brass: { freq: 380, bump: 0.0001, rough: 0.55, dark: 0.18, mottle: 7 },
  castIron: { freq: 170, bump: 0.0008, rough: 0.25, dark: 0.08, mottle: 5 },
};

const NOISE = /* glsl */ `
varying vec3 vFinPos;
float finHash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float finNoise(vec3 x) {
  vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(finHash(i), finHash(i + vec3(1,0,0)), f.x), mix(finHash(i + vec3(0,1,0)), finHash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(finHash(i + vec3(0,0,1)), finHash(i + vec3(1,0,1)), f.x), mix(finHash(i + vec3(0,1,1)), finHash(i + vec3(1,1,1)), f.x), f.y), f.z);
}
`;

export function classifyMaterial(m) {
  if (!m || !(m.isMeshStandardMaterial || m.isMeshPhysicalMaterial)) return null;
  if (m.userData.finish === false) return null;
  if (m.userData.finish) return m.userData.finish;
  if (m.transparent || m.map || m.userData.realTex || m.wireframe) return null;
  if (m.emissive && m.emissiveIntensity > 0 && m.emissive.getHex() !== 0) return null;
  const hsl = m.color.getHSL({});
  if (m.metalness >= 0.6) {
    if (hsl.h > 0.04 && hsl.h < 0.17 && hsl.s > 0.3) return 'brass';
    return 'steel';
  }
  if (hsl.l < 0.24 && hsl.s < 0.25 && m.metalness >= 0.4) return 'castIron';
  if (hsl.s > 0.45 && hsl.l > 0.12 && hsl.l < 0.62) return 'paint';
  return null;
}

function applyFinish(m, kind) {
  const k = KINDS[kind];
  if (!k) return;
  if (kind === 'paint') {
    m.metalness = 0; // la pintura es dieléctrica: el brillo lo da el reflejo, no el metal
    m.roughness = Math.min(Math.max(m.roughness, 0.26), 0.5);
  }
  m.userData.finishKind = kind;
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vFinPos;')
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
        vec4 finWp = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          finWp = instanceMatrix * finWp;
        #endif
        vFinPos = (modelMatrix * finWp).xyz;`,
      );
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\n${NOISE}`)
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        float finFine = finNoise(vFinPos * ${k.freq.toFixed(1)});
        float finMot = finNoise(vFinPos * ${k.mottle.toFixed(1)}) * 0.6 + finNoise(vFinPos * ${(k.mottle * 3.1).toFixed(1)}) * 0.4;
        roughnessFactor = clamp(roughnessFactor * (1.0 + ${k.rough.toFixed(3)} * (finMot - 0.5) * 2.0) + (finFine - 0.5) * ${(k.rough * 0.25).toFixed(3)}, 0.04, 1.0);
        diffuseColor.rgb *= 1.0 - ${k.dark.toFixed(3)} * smoothstep(0.35, 0.8, finMot);`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        {
          float finH = finFine * ${k.bump.toFixed(6)};
          vec3 finDpx = dFdx(-vViewPosition); vec3 finDpy = dFdy(-vViewPosition);
          vec3 finR1 = cross(finDpy, normal); vec3 finR2 = cross(normal, finDpx);
          float finDet = dot(finDpx, finR1);
          vec2 finDh = vec2(dFdx(finH), dFdy(finH));
          // se apaga de lejos para no generar brillo granulado (aliasing)
          float finFade = 1.0 - smoothstep(4.0, 14.0, length(vViewPosition));
          vec3 finGrad = sign(finDet) * (finDh.x * finR1 + finDh.y * finR2) * finFade;
          normal = normalize(abs(finDet) * normal - finGrad);
        }`,
      );
  };
  m.customProgramCacheKey = () => `fin-${kind}`;
  m.needsUpdate = true;
}

/** Aplica los acabados a todos los materiales de las raíces dadas (una vez por material). */
export function finishMaterials(roots) {
  const seen = new Set();
  const counts = {};
  roots.forEach((root) =>
    root.traverse((o) => {
      if (!o.isMesh) return;
      (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => {
        if (!m || seen.has(m) || m.userData.finishKind) return;
        seen.add(m);
        const kind = classifyMaterial(m);
        if (!kind) return;
        applyFinish(m, kind);
        counts[kind] = (counts[kind] ?? 0) + 1;
      });
    }),
  );
  return counts;
}

