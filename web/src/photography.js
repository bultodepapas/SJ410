import * as THREE from 'three'
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js'
import { finishTrim, surfaceGrain } from './trim.js'
import { finishGlass } from './glazing.js'
import { body } from './paint.js'

// Base pigmentada y barniz transparente. Las pequeñas ondulaciones de la
// chapa se mueven con cada panel y sólo afectan al reflejo de la laca.
const lacquer = { photo: { value: null }, outdoor: { value: false } }

function enamel(source) {
  const paint = new THREE.MeshPhysicalMaterial()
  THREE.MeshStandardMaterial.prototype.copy.call(paint, source)
  paint.defines = { STANDARD: '', PHYSICAL: '' }
  paint.metalness = .16
  paint.roughness = .32
  paint.clearcoat = .93
  paint.clearcoatRoughness = .095
  paint.specularIntensity = .48
  paint.customProgramCacheKey = () => 'enamel'
  paint.onBeforeCompile = shader => {
    shader.uniforms.land = lacquer.photo
    shader.uniforms.reflectLand = lacquer.outdoor
    shader.uniforms.peel = { value: surfaceGrain() }
    shader.vertexShader = 'varying vec3 enamelMM;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\nenamelMM = position * .1;')
    shader.fragmentShader = 'varying vec3 enamelMM; uniform sampler3D peel; uniform bool reflectLand; uniform sampler2D land; uniform mat3 normalMatrix;\n' +
      shader.fragmentShader.replace('#include <clearcoat_normal_fragment_maps>', `
        #include <clearcoat_normal_fragment_maps>
        vec3 surface = texture(peel, enamelMM / (64. * 1.15)).rgb - .5;
        vec3 panel = texture(peel, enamelMM / (64. * 122.)).rgb - .5;
        vec3 slope = normalMatrix * (.027 * surface + .008 * panel);
        clearcoatNormal = normalize(clearcoatNormal + slope / length(normalMatrix[0]));
      `).replace('#include <lights_physical_fragment>', `
        // Polvo de camino depositado en la franja inferior de las puertas.
        vec4 dirt = texture(peel, enamelMM / (64. * 17.));
        float spray = 1. - smoothstep(165., 470., enamelMM.y + 95. * dirt.x);
        float dust = spray * (.036 + .32 * pow(dirt.a, 3.) + .06 * surface.y);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.20, .146, .098), dust);
        roughnessFactor = min(1., roughnessFactor + dust);
        #include <lights_physical_fragment>
        material.clearcoat *= 1. - 2. * dust;
      `).replace('#include <opaque_fragment>', `
        // Recuperar en el reflejo del barniz el detalle que filtra el PMREM.
        if (reflectLand) {
          vec3 r = reflect(-geometryViewDir, geometryClearcoatNormal);
          vec3 ray = envMapRotation * inverseTransformDirection(r, viewMatrix);
          vec3 detail = textureLod(land, equirectUv(ray), 0.).rgb;
          vec3 soft = textureLod(land, equirectUv(ray), 2.7).rgb;
          vec3 ratio = clamp((detail + .01) / (soft + .01), .40, 2.);
          outgoingLight += (ratio - 1.) * clearcoatSpecularIndirect * material.clearcoat * .86;
        }
        #include <opaque_fragment>
      `)
  }
  return paint
}

export function vehicleFinish(model) {
  const paints = new Map()
  model.traverse(mesh => {
    if (!mesh.isMesh) return
    const m = mesh.material
    if (m.name === body && !m.isMeshPhysicalMaterial) {
      if (!paints.has(m)) paints.set(m, enamel(m))
      mesh.material = paints.get(m)
    }
  })
  finishTrim(model)
  finishGlass(model, lacquer)
}

// Red Hill Curve, Greg Zaal / Poly Haven (CC0). El ecuador de la panorámica
// queda a la altura de captura. El sol está en el píxel 566,158 del HDR 1K.
const yaw = 1.16
const sun = new THREE.Vector3().setFromSphericalCoords(8, Math.PI * 158.5 / 512,
  Math.PI / 2 - 2 * Math.PI * (566.5 / 1024 - .5) + yaw)

// Proyectar el asfalto en el plano de apoyo de las ruedas. Así el contacto
// se mantiene al orbitar, al hacer zoom y con el encuadre descentrado.
function landscape(photo, road) {
  road.colorSpace = THREE.SRGBColorSpace
  road.wrapS = road.wrapT = THREE.RepeatWrapping
  road.anisotropy = 4
  photo.generateMipmaps = true
  photo.minFilter = THREE.LinearMipmapLinearFilter
  photo.needsUpdate = true
  photo.wrapS = THREE.RepeatWrapping
  const material = new THREE.ShaderMaterial({
    depthWrite: false, toneMapped: false,
    uniforms: {
      panorama: { value: photo },
      asphalt: { value: road },
      origin: { value: new THREE.Vector3() },
      rotation: { value: new THREE.Matrix3().setFromMatrix4(new THREE.Matrix4().makeRotationY(-yaw)) },
    },
    vertexShader: `
      varying vec3 ray;
      void main() {
        vec4 eye = inverse(projectionMatrix) * vec4(position.xy, 0., 1.);
        ray = eye.xyz * mat3(viewMatrix);
        gl_Position = vec4(position.xy, 1., 1.);
      }`,
    fragmentShader: `
      #include <common>
      uniform sampler2D panorama;
      uniform sampler2D asphalt;
      uniform vec3 origin;
      uniform mat3 rotation;
      varying vec3 ray;
      void main() {
        vec3 dir = normalize(ray);
        vec3 eye = cameraPosition - origin;
        float range = eye.y / max(.00001, -dir.y);
        vec3 hit = eye + dir * range;
        float field = smoothstep(5., 8., length(hit.xz)) * smoothstep(-.3, -.065, dir.y)
          * smoothstep(length(eye.xz), length(eye.xz) + 5., range);
        vec2 coord = equirectUv(rotation * dir);
        vec3 distant = vec3(0.);
        if (field > 0.) {
          // Círculo de confusión sobre el fondo lejano.
          for (int i = 0; i < 12; i++) {
            float t = float(i) * 2.399963;
            vec2 offset = vec2(cos(t), 2.*sin(t)) * sqrt(float(i)/12.) * .00082;
            distant += textureLod(panorama, coord + offset, 0.).rgb / 12.;
          }
        }
        distant = 6. * distant / (1. + 4.85 * distant);
        distant = mix(vec3(dot(distant, vec3(.21,.72,.07))), distant, 1.35);
        vec3 gravel = texture2D(asphalt, hit.xz / 2.1).rgb;
        vec3 strata = texture2D(asphalt, vec2(hit.z, -hit.x) / 8.7).rgb;
        vec3 pavement = mix(gravel, strata, .32) * vec3(2.78, 2.68, 2.56);
        pavement *= .96 + .57 * smoothstep(2., 9., length(hit.xz));
        vec3 color = mix(pavement, distant, field);
        gl_FragColor = vec4(color, 1.);
        #include <colorspace_fragment>
      }`,
  })
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material)
  mesh.frustumCulled = false
  mesh.renderOrder = -10
  mesh.visible = false
  return mesh
}

export function daylight(renderer, scene, key, rim, asset, invalidate) {
  const room = scene.environment
  const indoor = key.position.clone()
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(12,12),
    new THREE.ShadowMaterial({ color: 0x0c1622, opacity: .54, depthWrite: false }))
  floor.rotation.x = -Math.PI/2
  floor.receiveShadow = true
  floor.visible = false
  floor.renderOrder = -2
  scene.add(floor, key.target)
  key.target.position.set(1, .48, 0)
  const map = key.shadow
  const pixels = Math.min(renderer.capabilities.maxTextureSize, innerWidth < 760 ? 1024 : 2048)
  map.mapSize.set(pixels, pixels)
  Object.assign(map.camera, { left: -3, right: 3, top: 3, bottom: -3, near: .1, far: 15 })
  map.camera.updateProjectionMatrix()
  map.normalBias = .004
  map.bias = -.00015
  renderer.shadowMap.type = THREE.PCFShadowMap
  map.radius = 2.6
  renderer.shadowMap.autoUpdate = false
  let sky, reflections, selected = true
  const buttons = document.getElementById('location')
  const viewer = document.getElementById('viewer')
  for (const button of buttons.children) button.onclick = () => {
    selected = button.value === 'road'
    for (const b of buttons.children) b.setAttribute('aria-pressed', b === button)
    invalidate()
  }

  Promise.all([
    new HDRLoader().loadAsync(asset('light/red_hill_curve_1k.hdr')),
    new THREE.TextureLoader().loadAsync(asset('light/asphalt.png')),
  ]).then(([hdr, road]) => {
    // Separar la fuente que proyecta sombra del cielo y el rebote del suelo.
    // Evita duplicar la energía del disco solar en el filtrado del entorno.
    const max = THREE.DataUtils.toHalfFloat(7)
    const data = hdr.image.data
    for (let i = 0; i < data.length; i++) if (data[i] > max) data[i] = max
    const pmrem = new THREE.PMREMGenerator(renderer)
    reflections = pmrem.fromEquirectangular(hdr).texture
    pmrem.dispose()
    lacquer.photo.value = hdr
    sky = landscape(hdr, road)
    scene.add(sky)
    invalidate()
  }).catch(() => console.warn('El entorno de carretera no está disponible. Se conserva el estudio.'))

  function prepare() {
    floor.visible = false
    if (sky) sky.visible = false
    renderer.shadowMap.needsUpdate = false
  }

  function light(car, full, ground, camera, changed) {
    const available = !!sky && full && camera.position.y > ground.y + .02
    const outside = available && selected
    lacquer.outdoor.value = outside
    buttons.hidden = !available
    viewer.classList.toggle('outdoors', outside)
    const shadows = full && camera.position.y > ground.y
    if (shadows && (!renderer.shadowMap.enabled || changed || !!sky?.visible !== outside)) {
      renderer.shadowMap.needsUpdate = true
    }
    key.castShadow = renderer.shadowMap.enabled = shadows
    if (sky) {
      sky.visible = outside
      sky.material.uniforms.origin.value.set(1.02, ground.y, 0)
    }
    floor.visible = shadows
    floor.position.copy(ground)
    floor.material.opacity = outside ? .47 : .045
    scene.environment = outside ? reflections : room
    scene.environmentRotation.y = outside ? yaw : 0
    if (car) {
      scene.environmentIntensity = outside ? 4.65 : .86
      renderer.toneMappingExposure = outside ? 1.24 : 1.04
    }
    renderer.toneMapping = outside ? THREE.AgXToneMapping : THREE.ACESFilmicToneMapping
    key.color.setHex(outside ? 0xffefda : 0xfff8ee)
    key.intensity = outside ? 3.55 : 2.4
    key.target.position.set(car ? 1 : 0, car ? .48 : 0, 0)
    if (outside) key.position.copy(key.target.position).add(sun)
    else key.position.copy(indoor).add(key.target.position)
    if (outside) rim.position.set(-4.7, 2.8, 2.75)
    else rim.position.set(2, 3, -4)
    rim.color.setHex(outside ? 0xfff0de : 0xd0e4ff)
    rim.intensity = outside ? 1.67 : 2
    return outside
  }
  return { prepare, light }
}
