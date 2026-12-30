import { Data3DTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, Vector3 } from 'three'
import { metals, syncPaint } from './paint.js'

// Acabados ilustrativos según las fotos 01, 68, 69, 72 y 74 de la unidad.
// El GLB conserva el color lineal. Ajustar su reflectancia sin perder el
// contraste entre el metal del rin, el flanco y el polvo sobre los tacos.
const finishes = new Map()
function finish(names, metal, roughness, gain, grainMM, relief, contrast, dust) {
  const recipe = { surface: [metal, roughness, gain], grain: [grainMM, relief, contrast], dust }
  for (const name of names) finishes.set(name, recipe)
}

// Cobertura de polvo [base, incremento al hombro, incremento en los tacos].
// Menos en las caras pulidas y más en los huecos de la fundición.
const tread = 'R19 / Tread compound'
finish([tread],                                0, .81, 1,    1.6, .36, .35, [.042, 0, .184])
finish(['R19 / Sidewall compound'],            0, .73, .96,   .9, .18, .18, [.056, .084, 0])
finish(['R19 / Raised mould lettering'],       0, .65, 1.13,  .8, .15, .17, [.068, .088, 0])
finish(['R20 / Smoked graphite casting',
        'R15 / Graphite wheel casting'],     .76, .37, .92,   .7, .08, .09, [.12, 0, 0])
finish(['R20 / Graphite recess',
        'R20 / Cap scallops'],               .63, .46, .83,   .8, .09, .10, [.16, 0, 0])
finish(['R20 / Turned aluminium'],           .89, .31, 1.07,  .4, .05, .06, [.075, 0, 0])
finish(['R20 / Polished alloy edge'],        .95, .19, .93,   .3, .02, .04, [.035, 0, 0])
finish(['R20 / Satin centre cap'],           .87, .28, 1.1,   .5, .06, .08, [.065, 0, 0])

finish(['R41 / Grafito texturado'],            0, .54, .37,  1.8, .17, .18)
finish(['A45 / Fibra de vidrio · grafito granulado'], .015, .54, .9, 1000/1020, .32, .29)
finish(['A45 / Nitrilo'],                     0, .61, 1,     .5, .15, .12)
finish(['A45 / Acero satinado'],             .9, .25, 1,     .3, .05, .05)
finish(['A45 / Casquillo pavonado'],        .61, .32, 1,     .4, .07, .06)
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
finish(['R25 / Polished gelcoat edge'],      .07, .23, 1,     .4, .04, .04)

// El grano del vinilo y del polipropileno sigue las escalas de los nodos
// Noise Texture de model/seats/geometry.py, en ciclos por metro.
const seatVinyl = 'SJ · Vinilo negro · grano fino'
const piping = ['SJ · Vivo rojo carmín', 'SJ · Vivo grafito']
finish([piping[0]],                            0, .315, 1,    .6, .12, .08)
finish([piping[1]],                            0, .36, 1,     .6, .12, .08)
finish([seatVinyl,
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
  varying vec3 vTrim;

  // Girar 180° alrededor de (1,1,1) para que las dos retículas no coincidan.
  vec3 turnGrain(vec3 p) {
    return vec3((p.x + p.y + p.z) * (2.0 / 3.0)) - p;
  }
`
const shading = /* glsl */ `
  vec3 pointMM = vTrim;
  vec4 fine = texture(trimVolume, pointMM / (${size}.0 * trimGrain.x)) * 2.0 - 1.0;
  vec4 coarse = texture(trimVolume, turnGrain(pointMM) / (${size}.0 * 13.7)) * 2.0 - 1.0;
  float mottling = trimGrain.z * (coarse.a + 0.7 * fine.a);
  metalnessFactor = trimSurface.x;
  roughnessFactor = trimSurface.y + 0.32 * mottling;
  diffuseColor.rgb *= trimSurface.z * (1.0 + mottling);
  vec3 slope = normalMatrix * (fine.rgb + 0.20 * turnGrain(coarse.rgb)) / length(normalMatrix[0]);
  normal = normalize(normal + trimGrain.y * (slope - normal * dot(slope, normal)));
`

const wheelUniforms = /* glsl */ `
  uniform bool wheelDust;
  uniform vec4 trimProfile;
  uniform vec3 trimDeposit;
`
const wheelShading = /* glsl */ `
  if (wheelDust) {
    // Coordenadas del GLB sin centrar para variar las manchas entre ruedas.
    // Se conservan las mismas vetas al cruzar del caucho a las letras.
    float dustPatch = texture(trimVolume, pointMM / (${size}.0 * 72.0)).a * 2.0 - 1.0;
    float grit = texture(trimVolume, pointMM / (${size}.0 * 3.6)).a * 2.0 - 1.0;
    float field = dustPatch + 0.74 * coarse.a + 0.56 * grit + 0.32 * fine.a;
    float veil = 0.28 + 1.44 * smoothstep(-0.74, 0.74, field);

    // El polvo de contacto marca los tacos. En el fondo del dibujo queda
    // sólo una película fina. El repuesto recibe polvo en suspensión.
    bool spare = trimProfile.w > 0.5;
    vec2 radial = (spare ? pointMM.zy : pointMM.xy) - trimProfile.xy;
    float depthMM = trimProfile.z - length(radial);
    float shoulder = 1.0 - smoothstep(14.0, 110.0, depthMM + 16.0 * dustPatch);
    float contact = 1.0 - smoothstep(1.5, 10.0, depthMM + 1.8 * grit);
    float cover = dot(trimDeposit, vec3(1.0, shoulder, contact)) * veil * (spare ? 0.28 : 0.75);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.20, 0.16, 0.119), cover);
    metalnessFactor *= 1.0 - cover;
    roughnessFactor = mix(roughnessFactor, 0.94, min(1.0, 2.2 * cover));
  }
`

// Tomar el centro y el radio de la banda para todos los materiales de
// cada rueda. El repuesto gira sobre X y las demás ruedas sobre Z.
function treadProfile(geometry) {
  if (!geometry.boundingBox) geometry.computeBoundingBox()
  const box = geometry.boundingBox
  const center = box.getCenter(new Vector3()).multiplyScalar(.1)
  const span = box.getSize(new Vector3()).multiplyScalar(.1)
  return [span.x < span.z ? center.z : center.x, center.y, span.y / 2, span.x < span.z ? 1 : 0]
}

// El aro pulido, las válvulas, el emblema y las tuercas conservan su metal.
// Mantener el contraste entre el frente torneado y las cavidades del rin.
const rimGain = new Map([
  ['R20 / Smoked graphite casting', .72], ['R20 / Turned aluminium', 1],
  ['R20 / Graphite recess', .23], ['R20 / Cap scallops', .45],
  ['R20 / Satin centre cap', .92], ['R15 / Graphite wheel casting', .55],
])
function targetOf(mesh) {
  const name = mesh.material.name
  if (name === seatVinyl) return 'seats'
  if (piping.includes(name)) return 'piping'
  if (rimGain.has(name)) return 'rims'
  if (['R25 / Satin graphite gelcoat', 'R15 / Black moulded roof', 'R25 / Polished gelcoat edge'].includes(name)) return 'roof'
  if (name === 'A45 / Fibra de vidrio · grafito granulado') return 'flareColor'
  // El soporte de la antena comparte el material del parachoques trasero.
  if (name === 'R15 / Textured guard' && mesh.parent.name !== 'body_screen') return 'bumper'
  if (['R30 / Guard powder coat', 'R25 / Guard / fine black powder coat',
       'R25 / Bumper / pebble grain'].includes(name)) return 'bumper'
}

// Metalicidad, rugosidad y ganancia. El segundo vector ajusta el tamaño
// del grano en mm, la amplitud de su normal y la variación de tono.
const bumperFinishes = {
  cromo:  { surface: [1, .074, 1], grain: [.32, .009, .012] },
  inox:   { surface: [.94, .31, 1], grain: [.42, .095, .085] },
  rugoso: { surface: [.04, .77, 1], grain: [1.9, .66, .48] },
}
// El pigmento cubre parte del moteado de la fibra sin alisar el laminado.
const paintedFlare = { surface: [.015, .49, 1], grain: [1000/1020, .23, .11] }

const prepared = new WeakSet()
const controls = new WeakMap()
export function finishTrim(scene) {
  if (controls.has(scene)) return controls.get(scene)
  const wheelDust = { value: true }
  const parts = []
  const profiles = new Map()
  scene.traverse(mesh => {
    if (mesh.isMesh && mesh.material.name === tread) {
      profiles.set(mesh.parent, treadProfile(mesh.geometry))
    }
  })
  scene.traverse(mesh => {
    let m = mesh.material
    if (!mesh.isMesh || !m.isMeshStandardMaterial) return
    const recipe = finishes.get(m.name)
    if (!recipe) return
    const target = targetOf(mesh)
    if (!target && prepared.has(m)) return
    // Las cuatro ruedas comparten material, pero tienen centros distintos.
    const profile = recipe.dust && profiles.get(mesh.parent)
    if (profile || target) m = mesh.material = m.clone()
    const compile = m.onBeforeCompile
    const key = m.customProgramCacheKey()
    const surface = { value: recipe.surface }, grain = { value: recipe.grain }
    if (target) {
      const base = m.color.clone()
      const gain = rimGain.get(m.name) ?? 1
      parts.push(options => {
        const finish = target === 'bumper' ? options.finish : 'color'
        const preset = target === 'flareColor' && options.flareColor
          ? paintedFlare : bumperFinishes[finish] ?? recipe
        surface.value = preset.surface
        grain.value = preset.grain
        const hex = metals[finish]?.hex || options[target]
        if (hex) m.color.set(hex).multiplyScalar(gain)
        else m.color.copy(base)
        syncPaint(mesh, m)
      })
    }
    prepared.add(m)
    m.customProgramCacheKey = () => key + (profile ? '/trim/wheel' : '/trim')
    m.onBeforeCompile = function (shader, renderer) {
      compile.call(this, shader, renderer)
      shader.uniforms.trimVolume = { value: surfaceGrain() }
      shader.uniforms.trimSurface = surface
      shader.uniforms.trimGrain = grain
      if (profile) {
        shader.uniforms.wheelDust = wheelDust
        shader.uniforms.trimProfile = { value: profile }
        shader.uniforms.trimDeposit = { value: recipe.dust }
      }
      // La retícula local del GLB es de 0,1 mm por unidad. Los movimientos
      // de puertas y el despiece se aplican después de esta proyección.
      shader.vertexShader = 'varying vec3 vTrim;\n' + shader.vertexShader.replace(
        '#include <begin_vertex>', '#include <begin_vertex>\n vTrim = position * 0.1;')
      shader.fragmentShader = uniforms + (profile ? wheelUniforms : '') + shader.fragmentShader.replace(
        '#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + shading + (profile ? wheelShading : ''))
    }
    m.needsUpdate = true
  })
  function apply(options) {
    wheelDust.value = options.dust !== false
    for (const update of parts) update(options)
  }
  controls.set(scene, apply)
  return apply
}
