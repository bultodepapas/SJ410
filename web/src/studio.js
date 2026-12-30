import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { sectionEdges } from './section.js'
import { trailRoad } from './trail-road.js'
import { trailView } from './trail-view.js'
import { daylight } from './photography.js'
import { hoodMirror } from './hood.js'
import { ambientContact } from './contact.js'
import { hatching } from './hatching.js'

const vec = (...args) => new THREE.Vector3(...args)
const up = vec(0, 1, 0)
export { cameras } from './cameras.js'
export const bench = [.0327, .92974, .36676]

// La sombra se calcula desde abajo una vez por pose. El desenfoque
// aumenta al alejarse del punto de contacto de cada rueda con el suelo.
function shadowMap(renderer, scene) {
  const size = 512
  const map = new THREE.WebGLRenderTarget(size, size)
  map.texture.generateMipmaps = true
  map.texture.minFilter = THREE.LinearMipmapLinearFilter
  const camera = new THREE.OrthographicCamera(-3, 3, 3, -3, .01, 6)
  camera.up.set(0, 0, 1)
  const depth = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    vertexShader: 'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    uniforms: { span: { value: 0 } },
    fragmentShader: `
      uniform float span;
      void main() {
        // Atenuar antes de promediar para conservar los tacos de las llantas.
        // R mantiene la profundidad relativa de los bancos de piezas.
        float h = gl_FragCoord.z * span;
        gl_FragColor = vec4(exp(-gl_FragCoord.z * 10.), exp(-h / vec3(.043, .155, .95)));
      }`,
  })
  // Integrar la penumbra una vez por pose. La huella, la parte baja de
  // las ruedas y el chasis se filtran con radios crecientes en metros.
  const shade = new THREE.WebGLRenderTarget(size, size, {
    format: THREE.RedFormat, depthBuffer: false,
    generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter,
  })
  const filter = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    depthWrite: false, depthTest: false,
    uniforms: { tex: { value: map.texture }, span: depth.uniforms.span },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy, 0., 1.);
      }`,
    fragmentShader: `
      uniform sampler2D tex;
      uniform float span;
      varying vec2 vUv;
      float blur(float radius, vec4 channel) {
        float r = radius / span;
        float lod = log2(r * float(textureSize(tex,0).x) * .46);
        float sum = 0., weight = 0.;
        for (int i = 0; i < 16; i++) {
          float t = (float(i) + .5) / 16.;
          float a = float(i) * 2.399963;
          vec2 offset = vec2(cos(a),sin(a)) * sqrt(t) * r;
          float w = exp(-2.5 * t);
          sum += w * dot(channel, textureLod(tex, vUv + offset, lod));
          weight += w;
        }
        return sum / weight;
      }
      void main() {
        float tread = blur(.038, vec4(0,1,0,0));
        float wheel = blur(.166, vec4(0,0,1,0));
        float chassis = blur(.74, vec4(0,0,0,1));
        float sky = (1. - .91 * chassis) * (1. - .94 * wheel) * (1. - tread);
        gl_FragColor = vec4(1. - sky);
      }`,
  }))
  filter.frustumCulled = false
  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { tex: { value: map.texture }, shade: { value: shade.texture }, vehicle: { value: false } },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = vec2(uv.x,1.-uv.y);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    fragmentShader: `
      uniform sampler2D tex;
      uniform sampler2D shade;
      uniform bool vehicle;
      varying vec2 vUv;
      void main() {
        if (vehicle) {
          gl_FragColor = vec4(.023,.028,.039,texture2D(shade,vUv).r);
          return;
        }
        float alpha = 0.;
        for(int i=0;i<36;i++) {
          float t = float(i) * 2.399963;
          vec2 delta = vec2(cos(t),sin(t)) * sqrt(float(i)/36.);
          alpha += texture2D(tex,vUv + delta*.009).r * .48;
          alpha += texture2D(tex,vUv + delta*.047).r * .52;
        }
        gl_FragColor = vec4(.049,.069,.089,alpha/36.);
      }`,
  })
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(1,1), material)
  plane.renderOrder = -1
  plane.rotation.x = -Math.PI/2
  plane.visible = false
  scene.add(plane)
  return {
    plane,
    bake(target, width) {
      plane.visible = false
      plane.position.copy(target)
      plane.scale.setScalar(width)
      camera.left = camera.bottom = -width/2
      camera.right = camera.top = width/2
      camera.far = width
      camera.near = .0001
      camera.position.copy(target)
      camera.lookAt(target.clone().add(up))
      camera.updateProjectionMatrix()
      depth.uniforms.span.value = width
      scene.overrideMaterial = depth
      renderer.setRenderTarget(map)
      renderer.render(scene, camera)
      scene.overrideMaterial = null
      if (material.uniforms.vehicle.value) {
        renderer.setRenderTarget(shade)
        renderer.render(filter, camera)
      }
      renderer.setRenderTarget(null)
      plane.visible = true
    },
  }
}

function floorGrid() {
  const grid = new THREE.GridHelper(15, 60, 0x546b7d, 0x61798b)
  grid.material.transparent = true
  grid.material.depthWrite = false
  grid.material.opacity = .19
  grid.visible = false
  return grid
}

export function studio(canvas, onNavigate, sectionPanel, configPanel, asset) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, stencil: true, powerPreference: 'high-performance' })
  renderer.setClearColor(0x000000, 0)
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.04
  const scene = new THREE.Scene()
  const env = new RoomEnvironment()
  const pmrem = new THREE.PMREMGenerator(renderer)
  scene.environment = pmrem.fromScene(env, .035).texture
  scene.environmentIntensity = .94
  env.dispose()
  pmrem.dispose()
  const key = new THREE.DirectionalLight(0xfff8ee, 2.4)
  key.position.set(-3, 5, 2.5)
  const rim = new THREE.DirectionalLight(0xd0e4ff, 2)
  rim.position.set(2, 3, -4)
  const grid = floorGrid()
  const shadow = shadowMap(renderer, scene)
  scene.add(key, rim, grid)
  const camera = new THREE.PerspectiveCamera(30, 1, .004, 100)
  const hatch = hatching(renderer, scene, camera, grid)
  let road, trail
  let hatched = false
  const controls = new OrbitControls(camera, canvas)
  controls.enableDamping = true
  controls.dampingFactor = .12
  controls.rotateSpeed = .72
  controls.zoomSpeed = .95
  controls.autoRotateSpeed = 1.25
  const pointer = new THREE.Vector2()
  const ray = new THREE.Raycaster()
  const small = matchMedia('(max-width:760px) and (min-height:551px), (max-width:760px) and (orientation:portrait)')
  const short = matchMedia('(max-height:550px) and (orientation:landscape)')
  let dirty = true, flight, active, isBench, isSolo, mobileTop, mode, shadowDirty = false
  let panelWidth = 0, panelHeight = 0, configuring = false
  const invalidate = () => { dirty = true }
  const lighting = daylight(renderer, scene, key, rim, asset, invalidate)
  const contact = ambientContact(renderer)
  const reflect = hoodMirror(renderer, scene, key, rim)
  controls.addEventListener('change', invalidate)
  controls.addEventListener('start', () => {
    flight = null
    onNavigate()
  })

  function measure() {
    const w = canvas.clientWidth, h = canvas.clientHeight
    const top = small.matches ? panelHeight || mobileTop : short.matches ? 8 : 20
    const compactCut = mode === 'car' && panelHeight && innerHeight <= 720 && innerHeight >= w
    const bottom = configuring && (small.matches || short.matches) ? 12 :
      small.matches ? compactCut ? 70 : 165 : short.matches ? 55 : Math.min(138, h*.18)
    const left = small.matches ? 0 : panelWidth || (['transmission','axles','chain','freewheel','pedals'].includes(mode) ? (short.matches ? 190 : 290) : mode === 'engine' && w < 1100 ? 208 : 0)
    const right = short.matches && ['transmission','pedals'].includes(mode) && !panelWidth ? 214 : left ? Math.min(w * .1, 110) : 0
    camera.aspect = w/h
    camera.setViewOffset(w, h, (right-left)/2 - (mode === 'car' && !left && !small.matches ? w * .034 : 0), (bottom-top)/2, w, h)
    camera.updateProjectionMatrix()
    return {
      width: left ? Math.max(.25, (w-left-right)/w) : small.matches ? .94 : short.matches ? .74 : .79,
      height: Math.max(.16, (h-top-bottom)/h * (small.matches ? .94 : mode === 'car' && !short.matches ? .98 : .91)),
    }
  }

  function bounds() {
    const box = new THREE.Box3()
    const pieces = []
    active.updateMatrixWorld(true)
    active.traverseVisible(o => {
      if (!o.isMesh) return
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox()
      const part = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld)
      pieces.push(part)
      box.union(part)
    })
    return { box, pieces }
  }

  // Encuadra las ocho esquinas de cada malla en la orientación elegida.
  // Al mirar de lado no se reserva espacio para las esquinas vacías del carro.
  let expanded
  function framing(direction, extent) {
    const { width, height } = measure()
    const { box, pieces } = extent ?? bounds()
    const center = box.getCenter(vec())
    const right = vec().crossVectors(up, direction).normalize()
    const vertical = vec().crossVectors(direction, right)
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov/2))
    const point = vec()
    let distance = 0
    for (const { min, max } of pieces) {
      for (let i = 0; i < 8; i++) {
        point.set(i&1 ? max.x : min.x, i&2 ? max.y : min.y, i&4 ? max.z : min.z).sub(center)
        const x = Math.abs(point.dot(right)) / (width*camera.aspect*tan)
        const y = Math.abs(point.dot(vertical)) / (height*tan)
        distance = Math.max(distance, point.dot(direction) + Math.max(x,y))
      }
    }
    return { center, distance }
  }

  function direction() {
    return camera.position.clone().sub(controls.target).normalize()
  }

  function move(dir, target, distance, smooth) {
    if (smooth && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const start = new THREE.Spherical().setFromVector3(direction())
      const end = new THREE.Spherical().setFromVector3(dir)
      end.theta = start.theta + Math.atan2(Math.sin(end.theta-start.theta), Math.cos(end.theta-start.theta))
      flight = { start, end, target, distance, origin: controls.target.clone(),
        radius: controls.getDistance(), time: performance.now() }
    } else {
      flight = null
      controls.target.copy(target)
      camera.position.copy(target).addScaledVector(dir, distance)
      camera.lookAt(target)
    }
    invalidate()
  }

  function fit(view, smooth = true, extent) {
    if (!active) return
    const dir = view ? vec(...view).normalize() : direction()
    const { center, distance } = framing(dir, extent)
    // En pantallas estrechas el banco de la aleta puede necesitar más de tres metros.
    controls.maxDistance = Math.max(controls.maxDistance, distance * 1.02)
    move(dir, center, distance, smooth)
  }

  function measurePanel() {
    configuring = configPanel && !configPanel.hidden
    const rect = (configuring ? configPanel : sectionPanel).getBoundingClientRect()
    panelWidth = rect.width ? rect.right + 12 : 0
    panelHeight = rect.height ? rect.bottom - canvas.getBoundingClientRect().top + 8 : 0
  }

  // Conservar el zoom relativo y el punto elegido con el ratón al abrir o
  // minimizar el panel. La orientación no cambia al alternar los planos.
  function layout() {
    if (trail) return invalidate()
    if (!active) return
    const dir = direction()
    const before = framing(dir).distance
    measurePanel()
    const after = framing(dir).distance
    if (before && after) {
      controls.maxDistance = Math.max(controls.maxDistance, after * 1.02)
      const ratio = after / before
      if (flight) {
        flight.radius *= ratio
        flight.distance *= ratio
      }
      const distance = controls.getDistance() * ratio
      camera.position.copy(controls.target).addScaledVector(dir, distance)
    }
    invalidate()
  }

  function resolution() {
    // Contener el coste de MSAA y la oclusión en pantallas de alta densidad.
    const pixels = canvas.clientWidth * canvas.clientHeight
    const limit = Math.max(1, Math.sqrt(2600000 / pixels))
    const ratio = Math.min(1.8, mode === 'car' ? Math.min(limit, Math.max(devicePixelRatio, 1.5)) : devicePixelRatio)
    if (renderer.getPixelRatio() !== ratio) renderer.setPixelRatio(ratio)
  }

  function resize() {
    resolution()
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false)
    if (trail) return invalidate()
    measurePanel()
    // Si cambia la orientación con la polea recogida, reservar espacio para F121.
    fit(null, false, expanded && expanded.pieces.length === bounds().pieces.length ? expanded : undefined)
    invalidate()
  }
  new ResizeObserver(resize).observe(canvas)
  new ResizeObserver(layout).observe(sectionPanel)
  if (configPanel) new ResizeObserver(layout).observe(configPanel)
  resize()

  function refreshGround() {
    shadowDirty = false
    const { box } = bounds()
    const center = box.getCenter(vec())
    center.y = box.min.y - (isBench ? .0003 : .003)
    grid.position.copy(center)
    grid.scale.setScalar(isBench ? .08 : 1)
    if (isSolo || renderer.clippingPlanes.length) {
      shadow.plane.visible = false
      return
    }
    const visible = grid.visible
    grid.visible = false
    shadow.plane.material.uniforms.vehicle.value = mode === 'car'
    lighting.prepare()
    shadow.bake(center, isBench ? .55 : 5.7)
    grid.visible = visible
  }

  function draw(delta, poseChanged) {
    if (!active) return
    if (flight) {
      const { start, end, target, distance, origin, radius, time } = flight
      const t = Math.min(1, (performance.now() - time)/540)
      const k = 1 - (1-t)**4
      const mix = (a,b) => a + (b-a)*k
      controls.target.lerpVectors(origin, target, k)
      camera.position.setFromSphericalCoords(mix(radius, distance), mix(start.phi, end.phi),
        mix(start.theta, end.theta)).add(controls.target)
      if (t === 1) flight = null
      dirty = true
    }
    controls.update(delta)
    if (!dirty) return
    const changed = shadowDirty || poseChanged
    if (shadowDirty) refreshGround()
    shadow.plane.visible = !isSolo && !renderer.clippingPlanes.length && camera.position.y > shadow.plane.position.y
    const full = mode === 'car' && !isSolo && !renderer.clippingPlanes.length
    const outside = lighting.light(mode === 'car', full, shadow.plane.position, camera, changed)
    reflect(active, camera, full)
    if (full) contact.render(scene, camera, outside)
    else renderer.render(scene, camera)
    if (hatched && renderer.clippingPlanes.length) hatch(active)
    dirty = false
  }
  return {
    fit, draw, grid, controls, invalidate, layout,
    startTrail(vehicle) {
      flight = null
      controls.enabled = false
      shadow.plane.visible = grid.visible = false
      road ??= trailRoad(asset,invalidate)
      trail = trailView({vehicle,road,scene,renderer,lighting,invalidate})
      dirty = true
    },
    drive(distance,shot,mask,playing) {
      const changed = dirty || playing
      dirty = false
      return trail.render(distance,shot,mask,changed)
    },
    stopTrail() {
      trail.close()
      trail = null
      controls.enabled = true
      shadowDirty = dirty = true
      measurePanel()
      fit(null,false)
    },
    rememberExpanded() { expanded = bounds() },
    bounds: () => bounds().box,
    clip(planes, fill = false) {
      if (renderer.clippingPlanes.length && !planes.length) shadowDirty = true
      hatched = fill
      renderer.clippingPlanes = planes
      invalidate()
    },
    detail(eye, center, distance) {
      measure()
      move(vec(...eye).normalize(), center, distance, false)
    },
    setup(model, parts, nextMode) {
      expanded = undefined
      mode = nextMode
      resolution()
      // Conservar contraste entre los rieles cromados y el fondo del banco.
      scene.environmentIntensity = ['piston','combustion','escape','alternador','engine','transmission','axles','chain','freewheel','pedals'].includes(mode) ? .46 : .94
      renderer.toneMappingExposure = ['piston','combustion','escape','alternador','engine','transmission','axles','chain','freewheel','pedals'].includes(mode) ? .81 : 1.04
      mobileTop = ['air','cooling','fender','thread','oil','wipers'].includes(mode) ? 172 : mode==='pedals' ? 280 : mode==='transmission' ? 277 : ['axles','chain','freewheel','pedals'].includes(mode) ? 257 : ['engine','car'].includes(mode) ? 211 : 137
      measurePanel()
      if (active) scene.remove(active)
      active = model
      active.traverse(o => {
        if (!o.isMesh) return
        if (mode === 'car') {
          o.castShadow = !o.material.transparent
          o.receiveShadow = true
        }
        if (Array.isArray(o.material)) o.material.forEach(sectionEdges)
        else sectionEdges(o.material)
      })
      scene.add(active)
      isBench = parts
      camera.near = parts ? .0005 : mode === 'car' ? .025 : .004
      controls.minDistance = parts ? .025 : .25
      controls.maxDistance = parts ? 3 : 60
      controls.autoRotate = false
      dirty = shadowDirty = true
    },
    ground(hide) {
      isSolo = hide
      shadowDirty = dirty = true
    },
    zoom(factor) {
      if (!active) return
      move(direction(), controls.target.clone(), controls.getDistance()*factor, true)
    },
    rotate(horizontal, vertical) {
      const s = new THREE.Spherical().setFromVector3(direction())
      s.theta += horizontal
      s.phi += vertical
      move(vec().setFromSpherical(s.makeSafe()), controls.target.clone(), controls.getDistance(), false)
    },
    pick(event) {
      const rect = canvas.getBoundingClientRect()
      pointer.set((event.clientX-rect.left)/rect.width*2-1, 1-(event.clientY-rect.top)/rect.height*2)
      ray.setFromCamera(pointer, camera)
      const meshes = []
      active.traverseVisible(o => { if (o.isMesh) meshes.push(o) })
      return ray.intersectObjects(meshes, false).find(hit =>
        renderer.clippingPlanes.every(plane => plane.distanceToPoint(hit.point) >= 0))
    },
  }
}
