import { FrontSide } from 'three'
import { glazingPresets } from './configuration.js'

// MeshStandard ya calcula la reflexión del entorno y de las luces. Al mezclar
// con la cabina, la absorción del vidrio solo debe atenuar lo que hay detrás.
// A incidencia rasante o ante un reflejo intenso, reservar más alfa para él.
const glass = `
  float cosine = saturate(dot(normal, geometryViewDir));
  float fresnel = F_Schlick(0.04, 1.0, cosine);
  float through = (1.0 - diffuseColor.a) * (1.0 - fresnel);
  diffuseColor.a = 1.0 - through / (1.0 + max3(totalSpecular));
  outgoingLight += totalSpecular * (1.0 / diffuseColor.a - 1.0);
  #include <opaque_fragment>
`

function pane(material, color, opacity, roughness, light) {
  material.color.setHex(color)
  // El GLB ya modela el espesor, incluida la cara interior.
  Object.assign(material, {
    transparent: true, side: FrontSide, depthWrite: false,
    metalness: 0, roughness, opacity,
  })
  if (material.userData.lamp) material.userData.restOpacity = opacity
  const compile = material.onBeforeCompile
  const key = material.customProgramCacheKey()
  material.customProgramCacheKey = () => key + (light ? '/window' : '/glass')
  material.onBeforeCompile = function (shader, renderer) {
    compile.call(this, shader, renderer)
    let reflection = ''
    if (light) {
      shader.uniforms.land = light.photo
      shader.uniforms.reflectLand = light.outdoor
      shader.fragmentShader = 'uniform bool reflectLand; uniform sampler2D land;\n' + shader.fragmentShader
      reflection = `
        if (reflectLand) {
          vec3 r = reflect(-geometryViewDir, normal);
          vec3 ray = envMapRotation * inverseTransformDirection(r, viewMatrix);
          vec3 sky = min(textureLod(land, equirectUv(ray), .3).rgb * 2., vec3(1.));
          vec3 image = sky * .23;
          outgoingLight += image;
          totalSpecular += image;
        }
      `
    }
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', reflection + glass)
  }
}

// Los prismas R17 están agrupados en una sola malla por parachoques.
// Redondear la normal de cada estría (paso de 4 mm) y teñir el retorno
// del reflector según la tulipa. Coordenadas locales del GLB en décimas de mm.
function prisms(material) {
  material.color.setHex(0xffffff)
  material.metalness = .75
  material.roughness = .19
  material.customProgramCacheKey = () => 'sj413q-prisms'
  material.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec3 prismTint;\n' + shader.vertexShader.replace(
      '#include <beginnormal_vertex>', `
      #include <beginnormal_vertex>
      bool rear = position.x > 0.0;
      float z = abs(position.z);
      float rib = fract((z - (rear ? 10.0 : 0.0)) / 40.0 + .5) - .5;
      objectNormal.z += sign(position.z) * rib * abs(objectNormal.x);
      prismTint = vec3(.95, .155, .003);
      if (rear && z < 5650.) {
        prismTint = z < 4850. ? vec3(.72, .75, .74) : vec3(.6, .005, .002);
      }
    `)
    shader.fragmentShader = 'varying vec3 prismTint;\n' + shader.fragmentShader.replace(
      '#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= prismTint;')
  }
}

// Tonos estimados de las fotos 00 y 72. La luneta y los dos cristales
// laterales fijos comparten el ajuste trasero, incluso con el portón abierto.
const windows = [
  { match: /^R22 \/ Laminated/, key: 'windshield', color: 0x171721, roughness: .082 },
  { match: /^(R22 \/ Drop glass|R74 · Vidrio)/, key: 'sideGlass', color: 0x0b1113, roughness: .069 },
  { match: /^(R22 \/ (Quarter|Tailgate)|O86 [|] Smoked safety glass)/, key: 'rearGlass', color: 0x080d0f, roughness: .072 },
]

function finish(material) {
  const name = material.name

  // Conservar separados los canales de lamps.js y la cubierta de cada óptica.
  if (/Cubierta curva|Headlamp • charged cover|Bumper beam cover|Sealed polycarbonate/.test(name)) {
    return pane(material, 0x273038, .085, .078)
  }
  if (/Projector crown glass|vidrio óptico/.test(name)) return pane(material, 0x40546a, .59, .23)
  if (/Dichroic driving lens|E46 · Tornasol/.test(name)) return pane(material, 0x6d69bc, .35, .095)
  if (name.includes('Optical polycarbonate')) return pane(material, 0x38404c, .11, .12)

  // Los prismas y retrorreflectores ya existen debajo de las tulipas.
  if (name.includes('Clear moulded internal prisms')) return prisms(material)
  if (/signal polycarbonate|Policarbonato ámbar|Amber polycarbonate/.test(name)) return pane(material, 0xe46303, .48, .12)
  if (name.includes('Rear • red PMMA')) return pane(material, 0xad0406, .5, .13)
  if (name.includes('Rear • clear PMMA')) return pane(material, 0x9a9fa1, .26, .14)

  if (/Silvered mirror face|First surface mirror/.test(name)) {
    material.metalness = 1
    material.roughness = .055
  } else if (/Vacuum metallized reflector|Reflector aluminizado|R44 \/ Aluminio óptico|R31 \/ Reflector/.test(name)) {
    material.metalness = .98
    material.roughness = .105
  }
}

export function finishGlass(scene, light) {
  const materials = new Set()
  const panes = []
  scene.traverse(mesh => {
    if (!mesh.isMesh) return
    const m = mesh.material
    const zone = windows.find(item => item.match.test(m.name))
    if (zone) panes.push({ mesh, m, zone })
    if (materials.has(m)) return
    materials.add(m)
    if (zone) pane(m, zone.color, glazingPresets.stock[zone.key] / 100, zone.roughness, light)
    else finish(m)
  })
  return options => {
    for (const { mesh, m, zone } of panes) {
      const level = (options[zone.key] ?? glazingPresets.stock[zone.key]) / 100
      // Incluso el vidrio sin película refleja el entorno. Atenuar el pigmento
      // en los extremos para evitar que la lámina parezca pintura opaca.
      m.opacity = Math.max(.035, Math.min(.975, level))
      if (options.tint) m.color.set(options.tint).multiplyScalar(.012 + .13 * level * (1 - level))
      else m.color.setHex(zone.color)
      // La inspección usa copias resaltadas o grupos de caras.
      if (mesh.material === m) continue
      for (const copy of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
        if (copy.name !== m.name) continue
        copy.color.copy(m.color)
        copy.opacity = m.opacity
      }
    }
  }
}
