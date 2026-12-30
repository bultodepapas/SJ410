import * as THREE from 'three'
import { sunShadow } from './sun.js'
import { finishTrim, surfaceGrain } from './trim.js'
import { finishGlass } from './glazing.js'
import { prepareHood, hoodReflection } from './hood.js'
import { skyVisibility } from './sky.js'
import { body } from './paint.js'

// Base pigmentada y barniz transparente. Las pequeñas ondulaciones de la
// chapa se mueven con cada panel y sólo afectan al reflejo de la laca.
const lacquer = { photo: { value: null }, outdoor: { value: false } }

function enamel(source, satin, hood) {
  const paint = new THREE.MeshPhysicalMaterial()
  THREE.MeshStandardMaterial.prototype.copy.call(paint, source)
  paint.defines = { STANDARD: '', PHYSICAL: '' }
  paint.metalness = .09
  paint.roughness = .32
  paint.clearcoat = .93
  paint.clearcoatRoughness = .078
  paint.specularIntensity = .48
  paint.customProgramCacheKey = () => hood ? 'enamel/hood' : 'enamel'
  paint.onBeforeCompile = shader => {
    shader.uniforms.satinFinish = satin
    if (hood) Object.assign(shader.uniforms, hood)
    shader.uniforms.land = lacquer.photo
    shader.uniforms.reflectLand = lacquer.outdoor
    shader.uniforms.peel = { value: surfaceGrain() }
    shader.vertexShader = 'varying vec3 enamelMM;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\nenamelMM = position * .1;')
    const mirror = hood ? 'uniform mat4 mirrorView; uniform sampler2D mirrorImage; uniform float mirrorWeight;\n' : ''
    shader.fragmentShader = mirror + 'varying vec3 enamelMM; uniform sampler3D peel; uniform float satinFinish; uniform bool reflectLand; uniform sampler2D land; uniform mat3 normalMatrix;\n' +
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
        roughnessFactor = min(1., roughnessFactor + dust + .22 * satinFinish);
        normal = normalize(normal + slope * satinFinish / length(normalMatrix[0]));
        #include <lights_physical_fragment>
        material.clearcoat *= (1. - 2. * dust) * (1. - .48 * satinFinish);
        material.clearcoatRoughness = mix(material.clearcoatRoughness, .46 + .12 * dirt.g, satinFinish);
      `).replace('#include <opaque_fragment>', `
        // Recuperar en el reflejo del barniz el detalle que filtra el PMREM.
        if (reflectLand && satinFinish < .5) {
          vec3 r = reflect(-geometryViewDir, geometryClearcoatNormal);
          vec3 ray = envMapRotation * inverseTransformDirection(r, viewMatrix);
          vec3 detail = textureLod(land, equirectUv(ray), .6).rgb * 2.;
          vec3 soft = textureLod(land, equirectUv(ray), 3.7).rgb * 2.;
          vec3 ratio = clamp((detail + .01) / (soft + .01), .40, 2.);
          outgoingLight += (ratio - 1.) * clearcoatSpecularIndirect * material.clearcoat * .86;
        }
        ${hood ? hoodReflection : ''}
        #include <opaque_fragment>
      `)
  }
  return paint
}

export function vehicleFinish(model, skyData) {
  const satin = { value: 0 }
  const hood = prepareHood(model, satin)
  const paints = new Map()
  model.traverse(mesh => {
    if (!mesh.isMesh) return
    const m = mesh.material
    if (m.name === body && !m.isMeshPhysicalMaterial) {
      let root = mesh
      while (root.parent !== model) root = root.parent
      if (root.userData.id === 'hood') mesh.material = enamel(m, satin, hood)
      else {
        if (!paints.has(m)) paints.set(m, enamel(m, satin))
        mesh.material = paints.get(m)
      }
    }
  })
  const trim = finishTrim(model)
  const glass = finishGlass(model, lacquer)
  const visibility = skyVisibility(model, skyData)
  return {
    apply(options) {
      satin.value = options.satin ? 1 : 0
      trim(options)
      glass(options)
    },
    pose(assembled, opening) {
      visibility.value = assembled ? .85 * (1 - .72 * opening) : 0
    },
  }
}

// Red Hill Curve, Greg Zaal / Poly Haven (CC0). El ecuador de la panorámica
// queda a la altura de captura. El sol está en el píxel 566,158 del HDR 1K.
const yaw = 1.16
const sun = new THREE.Vector3().setFromSphericalCoords(8, Math.PI * 158.5 / 512,
  Math.PI / 2 - 2 * Math.PI * (566.5 / 1024 - .5) + yaw)

// Proyectar el asfalto en el plano de apoyo de las ruedas. Así el contacto
// se mantiene al orbitar, al hacer zoom y con el encuadre descentrado.
function landscape(photo, road) {
  photo.colorSpace = THREE.SRGBColorSpace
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
      sunRay: { value: sun.clone().normalize() },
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
      uniform vec3 sunRay;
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
            vec2 offset = vec2(cos(t), 2.*sin(t)) * sqrt(float(i)/12.) * .00069;
            distant += textureLod(panorama, coord + offset, .32).rgb / 6.;
          }
        }
        distant = 6. * distant / (1. + 4.85 * distant);
        distant = mix(vec3(dot(distant, vec3(.21,.72,.07))), distant, 1.35);
        vec3 gravel = texture2D(asphalt, hit.xz / 2.1).rgb;
        vec3 strata = texture2D(asphalt, vec2(hit.z, -hit.x) / 8.7).rgb;
        vec2 slope = gravel.rg * 2. - 1.;
        vec3 groundNormal = normalize(vec3(slope.x * 1.45, 1., slope.y * 1.45));
        float dazzle = max(dot(groundNormal, normalize(sunRay-dir)), 0.);
        float grit = mix(gravel.b, strata.b, .24);
        vec3 pavement = vec3(1.04, .98, .92) * pow(grit, 2.2) * 2.3;
        pavement *= .54 + .84 * max(dot(sunRay, groundNormal), 0.);
        pavement += vec3(.067, .066, .064) * pow(dazzle, 12.);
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
  key.target.position.set(1, .48, 0)
  const map = key.shadow
  const pixels = Math.min(renderer.capabilities.maxTextureSize, innerWidth < 760 ? 1024 : 2048)
  map.mapSize.set(pixels, pixels)
  Object.assign(map.camera, { left: -3, right: 3, top: 3, bottom: -3, near: .1, far: 15 })
  map.camera.updateProjectionMatrix()
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(12,12), sunShadow(map.camera))
  floor.rotation.x = -Math.PI/2
  floor.receiveShadow = true
  floor.visible = false
  floor.renderOrder = -2
  scene.add(floor, key.target)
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
    new THREE.TextureLoader().loadAsync(asset('light/red_hill_2k.png')),
    new THREE.TextureLoader().loadAsync(asset('light/pavement.png')),
  ]).then(([hdr, road]) => {
    // El mapa ya viene sin la energía del disco solar (scripts/pack-light.mjs).
    sky = landscape(hdr, road)
    const pmrem = new THREE.PMREMGenerator(renderer)
    reflections = pmrem.fromEquirectangular(hdr).texture
    pmrem.dispose()
    lacquer.photo.value = hdr
    scene.add(sky)
    invalidate()
  }).catch(() => console.warn('El entorno de carretera no está disponible. Se conserva el estudio.'))

  function prepare() {
    floor.visible = false
    if (sky) sky.visible = false
    renderer.shadowMap.needsUpdate = false
  }

  function light(car, full, ground, camera, changed, heading = null) {
    const trail = heading !== null
    const available = !!sky && full && camera.position.y > ground.y + .02
    const outside = available && (selected || trail)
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
      if (sky.userData.heading !== heading) {
        sky.userData.heading = heading
        sky.material.uniforms.rotation.value.setFromMatrix4(new THREE.Matrix4().makeRotationY(-yaw-(heading||0)))
      }
      sky.material.uniforms.origin.value.set(1.02, ground.y, 0)
    }
    floor.visible = outside && !trail
    floor.position.copy(ground)
    scene.environment = outside ? reflections : room
    scene.environmentRotation.y = outside ? yaw+(heading||0) : 0
    if (car) {
      scene.environmentIntensity = outside ? 8.15 : .86
      renderer.toneMappingExposure = outside ? 1.28 : 1.04
    }
    renderer.toneMapping = outside ? THREE.AgXToneMapping : THREE.ACESFilmicToneMapping
    key.color.setHex(outside ? 0xffefda : 0xfff8ee)
    key.intensity = outside ? 3.55 : 2.4
    key.target.position.set(car ? 1 : 0, car ? .48 : 0, 0)
    if (outside) key.position.copy(sun).applyAxisAngle(scene.up,heading||0).add(key.target.position)
    else key.position.copy(indoor).add(key.target.position)
    if (outside) rim.position.set(-4.7, 2.8, 2.75)
    else rim.position.set(2, 3, -4)
    rim.color.setHex(outside ? 0xfff6ef : 0xd0e4ff)
    rim.intensity = outside ? 1.92 : 2
    return outside
  }
  return { prepare, light }
}
