// Escala, distancia (m) e intensidad en los nodos Noise Texture → Bump
// del banco. El rotor R35 hereda la textura del acero pasivado R34.
const finishes = new Map([
  ['R34 / Cast zinc',          [1770, 19e-6, .155]],
  ['R34 / Charcoal ABS',       [3650, 44e-6, .285]],
  ['R34 / Nylon 6',            [5400, 24e-6, .165]],
  ['R34 / Rubber band',        [3300, 55e-6, .240]],
  ['R34 / Yellow passivation', [1740, 10e-6, .110]],
  ['R35 / Rotor y láminas',    [1760, 17e-6, .140]],
])
const prepared = new WeakSet()

// Aproximación de la textura tridimensional en coordenadas locales. El
// gradiente cambia la normal de iluminación sin desplazar los vértices.
const noise = /* glsl */ `
varying vec3 benchPosition;
uniform vec3 benchFinish;
float benchGradient(ivec3 cell, vec3 d) {
  uvec3 v = uvec3(cell);
  uint h = (v.x * 73856093u) ^ (v.y * 19349663u) ^ (v.z * 83492791u);
  h = (h ^ (h >> 16u)) * 2246822519u;
  h = (h ^ (h >> 13u)) & 15u;
  float u = h < 8u ? d.x : d.y;
  float w = h < 4u ? d.y : ((h == 12u || h == 14u) ? d.x : d.z);
  return ((h & 1u) == 0u ? u : -u) + ((h & 2u) == 0u ? w : -w);
}
float benchNoise(vec3 p) {
  ivec3 cell = ivec3(floor(p));
  vec3 d = fract(p);
  vec3 s = d*d*d*(d*(d*6.0-15.0)+10.0);
  float f = 0.0;
  for (int i=0; i<8; ++i) {
    ivec3 corner = ivec3(i&1, (i>>1)&1, (i>>2)&1);
    vec3 w = mix(1.0-s, s, vec3(corner));
    f += w.x*w.y*w.z*benchGradient(cell+corner, d-vec3(corner));
  }
  return f;
}
vec3 benchNormal(vec3 n, vec3 pos) {
  vec3 p = benchPosition * benchFinish.x;
  float footprint = max(length(dFdx(p)), length(dFdy(p)));
  float h = 0.0;
  // fBM, detalle 2, rugosidad 0.5, lacunaridad 2. Descartar octavas
  // que ocuparían menos de dos píxeles por periodo.
  for (int i=0; i<3; ++i) {
    float freq = exp2(float(i));
    float weight = 1.0-smoothstep(0.25, 0.5, footprint*freq);
    if (weight > 0.0) h += weight*benchNoise(p*freq)/freq;
  }
  h *= (0.5/1.75) * benchFinish.y * benchFinish.z;
  vec3 dx = dFdx(pos), dy = dFdy(pos);
  vec3 a = cross(dy,n), b = cross(n,dx);
  float det = dot(dx,a);
  vec3 grad = dFdx(h)*a + dFdy(h)*b;
  return normalize(n - grad*sign(det)/max(abs(det), 1e-16));
}
`

export function hardwareFinish(scene) {
  scene.traverse(o => {
    const m = o.material
    if (!o.isMesh || !m.isMeshStandardMaterial || prepared.has(m)) return
    const finish = finishes.get(m.name)
    if (!finish) return
    prepared.add(m)
    m.customProgramCacheKey = () => 'sj413q-hardware-fbm'
    m.onBeforeCompile = shader => {
      shader.uniforms.benchFinish = { value: finish }
      shader.vertexShader = 'varying vec3 benchPosition;\n' + shader.vertexShader.replace(
        '#include <begin_vertex>', '#include <begin_vertex>\nbenchPosition = position;')
      shader.fragmentShader = noise + shader.fragmentShader.replace(
        '#include <normal_fragment_maps>',
        '#include <normal_fragment_maps>\nnormal = benchNormal(normal, -vViewPosition);')
    }
    m.needsUpdate = true
  })
}
