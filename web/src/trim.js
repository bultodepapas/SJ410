import { Data3DTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, Vector3 } from 'three'

// Acabados ilustrativos según las fotos 01, 68, 69, 72 y 74 de la unidad.
// El GLB conserva el color lineal. Ajustar su reflectancia sin perder el
// contraste entre el metal del rin, el flanco y el polvo sobre los tacos.
const finishes = new Map()
function finish(names, metal, roughness, gain, grainMM, relief, contrast) {
  const recipe = { surface: [metal, roughness, gain], grain: [grainMM, relief, contrast] }
  for (const name of names) finishes.set(name, recipe)
}

const tread = 'R19 / Tread compound'
finish([tread],                                0, .79, 1,    1.6, .36, .48)
finish(['R19 / Sidewall compound'],            0, .62, .96,   .9, .18, .18)
finish(['R19 / Raised mould lettering'],       0, .53, .96,   .8, .15, .17)
finish(['R20 / Smoked graphite casting',
        'R15 / Graphite wheel casting'],     .76, .33, .92,   .7, .08, .09)
finish(['R20 / Graphite recess',
        'R20 / Cap scallops'],               .63, .43, .83,   .8, .09, .10)
finish(['R20 / Turned aluminium'],           .89, .29, 1.07,  .4, .05, .06)
finish(['R20 / Polished alloy edge'],        .95, .17, .93,   .3, .02, .04)
finish(['R20 / Satin centre cap'],           .87, .26, 1.1,   .5, .06, .08)

finish(['R41 / Grafito texturado'],            0, .54, .37,  1.8, .17, .18)
finish(['R25 / Bumper / pebble grain',
        'R15 / Textured guard'],               0, .51, 1.3,  1.1, .32, .22)
finish(['R30 / Guard powder coat',
        'R25 / Guard / fine black powder coat',
        'R21 / Rails • charcoal enamel'],    .12, .44, 1.3,   .8, .21, .16)
finish(['R28 / Black housing • fine grained',
        'R34 / Charcoal ABS',
        'R26 / ABS moulding'],                 0, .43, 1,     .6, .14, .12)
finish(['R22 / Charcoal EPDM  |  extruded',
        'R27 / Weatherstrip',
        'R25 / Moulded black elastomer',
        'R16 / Moulded window lip'],           0, .48, 1,     .5, .11, .13)
finish(['R25 / Satin graphite gelcoat',
        'R15 / Black moulded roof'],           0, .41, 1.15, 1.2, .13, .14)

// El grano del vinilo y del polipropileno sigue las escalas de los nodos
// Noise Texture de model/seats/geometry.py, en ciclos por metro.
finish(['SJ · Vinilo negro · grano fino',
        'R26 / Black grain vinyl',
        'R54 · Vinilo gris'],                  0, .41, 1, 1000/835, .25, .15)
finish(['SJ · Polipropileno',
        'R23 / Cabin trim • grain',
        'R24 / Cabin trim • grain',
        'R13  /  Graphite dashboard'],         0, .52, 1, 1000/1460, .21, .19)
finish(['R16 / Black seat fabric',
        'R54 · Tapizado',
        'R54 · Bandas'],                       0, .79, 1,     .9, .33, .22)

// Un solo volumen repetible para todo el carro, sin UV. A contiene la altura
// y RGB su pendiente negativa por diferencias centradas. El filtrado mipmap
// atenúa a la vez el relieve y la variación de color al alejar la cámara.
const size = 64
let volume
export function surfaceGrain() {
  return volume ??= grainVolume()
}

function grainVolume() {
  const height = new Uint8Array(size ** 3)
  const data = new Uint8Array(height.length * 4)
  let seed = 413
  for (let i = 0; i < height.length; i++) {
    seed = Math.imul(seed, 1664525) + 1013904223
    height[i] = seed >>> 24
  }
  const mask = size - 1
  const index = (x, y, z) => (x & mask) + size * ((y & mask) + size * (z & mask))
  for (let z = 0; z < size; z++) for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = index(x, y, z)
    data[4*i]   = 127.5 + .5 * (height[index(x-1,y,z)] - height[index(x+1,y,z)])
    data[4*i+1] = 127.5 + .5 * (height[index(x,y-1,z)] - height[index(x,y+1,z)])
    data[4*i+2] = 127.5 + .5 * (height[index(x,y,z-1)] - height[index(x,y,z+1)])
    data[4*i+3] = height[i]
  }
  const map = new Data3DTexture(data, size, size, size)
  map.wrapS = map.wrapT = map.wrapR = RepeatWrapping
  map.magFilter = LinearFilter
  map.minFilter = LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.needsUpdate = true
  return map
}

const uniforms = /* glsl */ `
  uniform sampler3D trimVolume;
  uniform vec3 trimSurface;
  uniform vec3 trimGrain;
  uniform mat3 normalMatrix;
  varying vec4 vTrim;

  // Girar 180° alrededor de (1,1,1) para que las dos retículas no coincidan.
  vec3 turnGrain(vec3 p) {
    return vec3((p.x + p.y + p.z) * (2.0 / 3.0)) - p;
  }
`
const shading = /* glsl */ `
  vec3 pointMM = vTrim.xyz;
  vec4 fine = texture(trimVolume, pointMM / (${size}.0 * trimGrain.x)) * 2.0 - 1.0;
  vec4 coarse = texture(trimVolume, turnGrain(pointMM) / (${size}.0 * 13.7)) * 2.0 - 1.0;
  float mottling = trimGrain.z * (coarse.a + 0.7 * fine.a);
  metalnessFactor = trimSurface.x;
  roughnessFactor = trimSurface.y + 0.32 * mottling;
  diffuseColor.rgb *= trimSurface.z * (1.0 + mottling);
  diffuseColor.rgb *= 1.0 + vTrim.w * vec3(1.0, 0.91, 0.80);
  vec3 slope = normalMatrix * (fine.rgb + 0.20 * turnGrain(coarse.rgb)) / length(normalMatrix[0]);
  normal = normalize(normal + trimGrain.y * (slope - normal * dot(slope, normal)));
`

// La banda de la rueda de repuesto gira sobre X. Las demás, sobre Z.
// En los últimos 9 mm del radio aumenta el polvo. Los surcos quedan negros.
function treadProfile(geometry) {
  if (!geometry.boundingBox) geometry.computeBoundingBox()
  const box = geometry.boundingBox
  const center = box.getCenter(new Vector3()).multiplyScalar(.1)
  const span = box.getSize(new Vector3()).multiplyScalar(.1)
  return [span.x < span.z ? center.z : center.x, center.y, span.y / 2, span.x < span.z ? 1 : 0]
}

const prepared = new WeakSet()
export function finishTrim(scene) {
  scene.traverse(mesh => {
    let m = mesh.material
    if (!mesh.isMesh || !m.isMeshStandardMaterial || prepared.has(m)) return
    const recipe = finishes.get(m.name)
    if (!recipe) return
    const compile = m.onBeforeCompile
    const key = m.customProgramCacheKey()
    // Las cuatro ruedas comparten material, pero tienen centros distintos.
    let profile = [0, 0, 0, 0]
    if (m.name === tread) {
      profile = treadProfile(mesh.geometry)
      m = mesh.material = m.clone()
    }
    prepared.add(m)
    m.customProgramCacheKey = () => key + '/trim'
    m.onBeforeCompile = function (shader, renderer) {
      compile.call(this, shader, renderer)
      shader.uniforms.trimVolume = { value: surfaceGrain() }
      shader.uniforms.trimSurface = { value: recipe.surface }
      shader.uniforms.trimGrain = { value: recipe.grain }
      shader.uniforms.trimProfile = { value: profile }
      // La retícula local del GLB es de 0,1 mm por unidad. Los movimientos
      // de puertas y el despiece se aplican después de esta proyección.
      shader.vertexShader = 'uniform vec4 trimProfile; varying vec4 vTrim;\n' + shader.vertexShader.replace(
        '#include <begin_vertex>', /* glsl */ `#include <begin_vertex>
        vTrim = vec4(position * 0.1, 0.0);
        if (trimProfile.z > 0.0) {
          vec2 p = trimProfile.w > 0.5 ? vTrim.zy : vTrim.xy;
          float depthMM = trimProfile.z - distance(p, trimProfile.xy);
          vTrim.w = 1.7 * (1.0 - smoothstep(1.0, 10.0, depthMM)) - 0.45;
        }`)
      shader.fragmentShader = uniforms + shader.fragmentShader.replace(
        '#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + shading)
    }
    m.needsUpdate = true
  })
}
