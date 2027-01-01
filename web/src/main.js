import { trailPanel } from './trail.js'
import { setupLanguage } from './language.js'
import { AnimationMixer, Box3, LoopOnce, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import {
  createIcons, createElement, Box, Layers, Cog, Bolt, Zap, Lightbulb, CircleHelp, Maximize, Minimize,
  ListTree, ChevronDown, Plus, Minus, CarFront, Scan, Grid3x3, Rotate3d, Mouse,
  DoorOpen, DoorClosed, PanelRightOpen, X, RotateCcw, Play, Pause, Eye, EyeOff, Focus,
  Slice, ArrowLeftRight, Crosshair, BetweenVerticalStart, Undo2, Gauge, StepBack, StepForward, Repeat,
  SlidersHorizontal, Pipette, Link, Mountain, Warehouse, Globe, Camera,
} from 'lucide'
import { configurator } from './configurator.js'
import { mountedSpots, spotGroups } from './configuration.js'
import { bullbarPieces, spotPieces } from './bullbar.js'
import { loadSky } from './sky.js'
import { vehicleFinish } from './photography.js'
import { bodyPaint } from './paint.js'
import { mountSuspension, suspensionAsset } from './suspension.js'
import { mountFlares } from './flares.js'
import vehicleTrace from './pieces.json' with { type: 'json' }
import { indexVehicle, inspection } from './pieces.js'
import { sectionControls } from './section.js'
import { advance, engineLabel, pistonGauge } from './engine.js'
import { pedalPanel } from './pedals.js'
import { hubPanel } from './freewheel.js'
import { powertrain, chainPanel, addTyres } from './chain.js'
import { axlePanel } from './axles.js'
import { transmissionPanel, traceDrive, trialAt } from './driveline.js'
import { cycleDisplay, ignitionAngle, accessories } from './cycle.js'
import { offsetAt, relativeOffsetAt } from './explosion.js'
import { rearOpening } from './tailgate.js'
import { setupWipers } from './wipers.js'
import { internalSystems } from './internals.js'
import { hardwareFinish } from './parts-materials.js'
import { lampControls } from './lamps.js'
import { wireViewer } from './electrical.js'
import { studio, cameras, bench } from './studio.js'

const $ = selector => document.querySelector(selector)
const $$ = selector => [...document.querySelectorAll(selector)]
const canvas = $('#stage')
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
const cache = new Map()
let circuitViewer, lamps
// El HTML portátil incluye los recursos. La versión web los descarga a demanda.
const embedded = JSON.parse($('#embedded')?.textContent || '{}')
$('#embedded')?.remove()
const asset = path => embedded[path] || './' + path + (
  path === 'model/sj413q.glb' || path === 'light/sky.bin' ? '?v=' + vehicleTrace.sha256 : '')
const skyData = loadSky(asset('light/sky.bin'))
const initialSubtitle = $('#subtitle').innerHTML
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const small = matchMedia('(max-width:760px)')
const icon = (symbol) => createElement(symbol, { 'aria-hidden': 'true' })
createIcons({ icons: { SlidersHorizontal, Pipette, Link, Mountain, Warehouse, Globe, Camera, Focus, Slice, ArrowLeftRight, Crosshair, BetweenVerticalStart, Undo2,
  Gauge, StepBack, StepForward, Repeat, EyeOff, Box, Layers, Cog, Bolt, Zap, Lightbulb, CircleHelp, Maximize, ListTree, ChevronDown, Plus, Minus,
  CarFront, Scan, Grid3x3, Rotate3d, Mouse, DoorOpen, PanelRightOpen, X, RotateCcw, Play, Pause }, attrs: { 'aria-hidden': 'true' } })

let trail, view, active, mode, request = 0, selected, pieces, section, pointerDown
setupLanguage(() => view?.layout())
let cycles = 0, chosenPlug = 1
let distance = 0, doors = 0, doorTarget = 0, hood = 0, hoodTarget = 0, playing = false, direction = 1
let tail = 0, tailTarget = 0
let needsFrame = false
const parts = () => mode === 'parts'
const rigBars = $$('#pistons span')
const rigs = {
  engine: { start: 1, span: 360, seconds: 12, eye: [-.51,.32,1] },
  pedals: { start: 1, span: 360, seconds: 12, eye: [1,.18,.19] },
  freewheel: { start: 1, span: 480, seconds: 16, eye: [.19,.13,1] },
  chain: { start: 1, span: 4000, seconds: 4000/30, eye: [-.41,.97,1] },
  axles: { start: 1, span: 480, seconds: 20, eye: [.54,.28,-.14] },
  transmission: { start: 1, span: 800, seconds: 800/24, eye: [-.6,.98,1] },
  internals: { start: 31, span: 120, seconds: 5, eye: [-.35,.55,1] },
  alternador: { probe: 'shell52', axis: 'x', travel: 'Protector', start: 1, span: 240, seconds: 10, eye: [-.58,.37,1] },
  escape: { probe: 'top49', axis: 'y', travel: 'Escudo', start: 1, span: 240, seconds: 10, eye: [-.42,.42,1] },
  combustion: { probe: 'thermo', axis: 'y', sign: -1, travel: 'Termostato', start: 1, span: 240, seconds: 10, eye: [-.16,.94,1] },
  piston: { start: 1, span: 240, seconds: 10, eye: [-1.15,.37,1] },
  starter: { probe: 'pinion', axis: 'x', travel: 'Avance', start: 505, span: 15, seconds: 5, eye: [1,.40,-.55] },
  fender: { probe: 'lens', axis: 'z', travel: 'Tulipa', start: 1, span: 160, seconds: 160/24, eye: [.74,.42,1] },
  cooling: { start: 1, span: 120, seconds: 5, eye: [1,.35,.53] },
  air: { probe: 'element', axis: 'y', travel: 'Cartucho', start: 1, span: 240, seconds: 10, eye: [-.75,.38,1] },
  oil: { probe: 'can', axis: 'y', travel: 'Avance', start: 1, span: 264, seconds: 11, eye: [.55,-.44,1] },
  wipers: { start: 333, span: 72, seconds: 3, eye: [-1,.28,.16] },
  thread: { probe: 'nut', axis: 'y', travel: 'Avance', start: 1, span: 520, seconds: 520/24, eye: [.45,.3,1] },
}
const inside = () => Object.hasOwn(rigs, mode)
const millimeters = new Intl.NumberFormat('es-CO',{ minimumFractionDigits: 2, maximumFractionDigits: 2 })
const groups = () => mode === 'engine' ? active.engine : inside() ? active.systems :
  active.configuration?.rack === false ? active.withoutRack : active.scene.children
const visible = () => groups().filter(group => group.visible)
const setPressed = (el, value) => el.setAttribute('aria-pressed', String(value))

function controlName(el, text) {
  el.title = text
  el.setAttribute('aria-label', text)
}

function spin(enabled) {
  view.controls.autoRotate = enabled
  setPressed($('#spin'), enabled)
}

function setView(index) {
  $('#viewer').classList.remove('optics-detail')
  $$('#cameras button').forEach((button, i) => setPressed(button, i === index))
}

function chooseView(index) {
  spin(false)
  setView(index)
  view.fit(cameras[index][1])
}

cameras.forEach(([label], index) => {
  const button = document.createElement('button')
  const img = new Image()
  img.src = asset('views/' + index + '.png')
  img.alt = ''
  img.draggable = false
  button.append(img, label)
  button.onclick = () => chooseView(index)
  $('#cameras').append(button)
})

const config = configurator({
  onOpen() {
    trail?.stop()
    openPanel(false)
    section.collapse()
    clearSelection()
    spin(false)
    if (mode === 'exploded') pause()
  },
  layout: () => view.layout(),
  focus(system) {
    spin(false)
    section.close()
    clearSelection()
    for (const group of groups()) group.visible = !system || group.userData.id === system
    visibilityChanged(false)
    setView(system ? -1 : 0)
    view.fit(system === 'cabin' ? [-.68,.65,1] : system === 'axles' ? [-.64,.63,1] : cameras[0][1])
  },
  axleView(end) {
    spin(false)
    setView(-1)
    if (end === 'both') return view.fit([-.64,.63,1])
    // Encuadres en metros alrededor de los dos puentes de F31. Compartir
    // el encuadre de ambos montajes también a mitad del despiece.
    const rear = end === 'rear'
    const center = groups().find(g => g.userData.id === 'axles').position.clone()
    center.add(new Vector3(rear ? 2.03 : 0, .14, 0))
    const box = new Box3().setFromCenterAndSize(center, new Vector3(.86, .68, 1.42))
    view.fit([rear ? 1 : -1, .46, .55], true, { box, pieces: [box] })
  },
  async prepare() {
    const vehicle = active
    const extra = await loader.loadAsync(suspensionAsset(embedded))
    extra.scene.traverse(o => {
      if (o.isMesh) o.castShadow = o.receiveShadow = true
    })
    const finish = vehicleFinish(extra.scene)
    const paint = bodyPaint(extra.scene)
    vehicle.suspension = mountSuspension(vehicle, extra.scene)
    vehicle.finishSuspension = options => {
      finish.apply(options)
      paint(options.paint)
    }
  },
  apply(options) {
    const previous = active.configuration
    const rackChanged = (previous?.rack ?? true) !== options.rack
    const all = visible().length === groups().length
    active.configuration = options
    active.paint(options.paint)
    active.finish.apply(options)
    active.flares(options)
    active.finishSuspension?.(options)
    if (rackChanged || previous?.bullbar !== options.bullbar || previous?.springs !== options.springs ||
        previous?.flares !== options.flares || spotGroups.some(({ key }) => previous?.[key] !== options[key])) {
      clearSelection()
      if (rackChanged) {
        active.rack.visible = options.rack && all
        if (!visible().length) {
          groups().forEach(g => { g.visible = true })
          view.fit(cameras[0][1])
        }
        buildPanel()
      }
      const excluded = new Set(options.bullbar ? [] : active.guard)
      const mounted = mountedSpots(options)
      for (const [channel, parts] of Object.entries(active.spots)) {
        if (!mounted[channel]) for (const piece of parts) excluded.add(piece)
      }
      active.suspension?.(options.springs === 'd86', excluded)
      pieces.exclude(excluded)
      lamps.equipment(mounted)
      section.reframe()
      view.ground(mode === 'exploded' || visible().length !== groups().length)
    }
    view.invalidate()
  },
})

function openPanel(show) {
  if (show) config.close()
  lamps?.close()
  if (show) section.collapse()
  $('#systems').setAttribute('aria-expanded', String(show))
  $('#panel').hidden = !show
  if (show) $('#closePanel').focus({ preventScroll: true })
}

function syncPanel() {
  const shown = visible()
  const count = shown.length
  config.setFocus(count === 1 ? shown[0].userData.id : null)
  const hidden = pieces.hidden.size
  $('#showAll').disabled = count === groups().length && !hidden
  $('#mechanics').hidden = inside() || parts()
  $('#undoHidden').hidden = !hidden
  $('#undoHidden span').textContent = hidden
  controlName($('#undoHidden'), 'Recuperar última pieza (' + hidden + ')')
  const singleSystem = count === 1 && mode === 'exploded'
  if (singleSystem) pause()
  $('#motion').hidden = mode === 'car' || singleSystem
  $('#restore').hidden = !singleSystem
  $('#hood').hidden = mode !== 'car' || !shown.some(group => group.userData.id === 'hood')
  $('#doors').hidden = mode !== 'car' || !shown.some(group => group.userData.pivot)
  $('#tailgate').hidden = mode !== 'car' || !shown.some(group => group.userData.opening)
  $('#openings').hidden = $('#hood').hidden && $('#doors').hidden && $('#tailgate').hidden
  $('#systems span').textContent = count === 1 ? shown[0].userData.label : parts() ? 'Conjuntos' : 'Sistemas'
  $$('#items .item').forEach((row, i) => {
    const group = groups()[i]
    const solo = group.visible && count === 1
    row.classList.toggle('off', !group.visible)
    row.classList.toggle('on', solo)
    const [focus, eye] = row.children
    setPressed(focus, solo)
    focus.title = solo ? 'Mostrar todo' : 'Aislar ' + group.userData.label
    controlName(eye, (group.visible ? 'Ocultar ' : 'Mostrar ') + group.userData.label)
    eye.replaceChildren(icon(group.visible ? Eye : EyeOff))
    eye.disabled = solo
  })
}

function buildPanel() {
  $('#items').replaceChildren(...groups().map(group => {
    const row = document.createElement('div')
    row.className = 'item'
    const focus = document.createElement('button')
    focus.append(icon(Focus), group.userData.label)
    focus.onclick = () => {
      isolate(group.visible && visible().length === 1 ? null : group)
      if (small.matches) openPanel(false)
    }
    const eye = document.createElement('button')
    eye.onclick = () => {
      clearSelection()
      if(mode==='axles') axles.reset()
      group.visible = !group.visible
      if (group.visible) pieces.refresh(group)
      visibilityChanged(true)
    }
    row.append(focus, eye)
    return row
  }))
  syncPanel()
}

function visibilityChanged(refit = true) {
  syncPanel()
  view.ground(visible().length !== groups().length || mode === 'exploded' || inside())
  section.reframe()
  if (refit) view.fit()
}

function isolate(group) {
  if(mode==='axles') axles.reset()
  clearSelection()
  if (!group) pieces.reset()
  groups().forEach(g => { g.visible = !group || group === g })
  if (group) pieces.refresh(group)
  if (mode === 'wipers') {
    visibilityChanged(false)
    view.fit(group?.userData.id === 'linkage' ? [1,.14,.12] : rigs.wipers.eye)
  } else visibilityChanged()
}

function clearSelection() {
  pieces?.clear()
  selected = null
  $('#selection').hidden = true
  view.invalidate()
}

function inspect(hit) {
  clearSelection()
  if (!hit) return
  const mesh = hit.object
  let group = inside() ? groups().find(g => g.userData.id === mesh.userData.system) : mesh
  if (!inside()) while (group.parent !== active.scene) group = group.parent
  const piece = pieces.select(hit, group, parts() || inside())
  selected = group
  const { label, parts: total } = group.userData
  $('#selection small').textContent = piece ? label : total.toLocaleString('es-CO') + ' objetos en Blender'
  const name = piece?.label ?? piece?.userData.part ?? label
  $('#selection strong').textContent = mode === 'engine' ? engineLabel(name) : name
  $('#selection strong').title = name
  $('#selection').hidden = false
  const wheelBrake = /^(Brake disc|Brake drum|Caliper|Front friction pad|Steel backing plate|Curved lining|Wheel cylinder|Brake hose|Master tube)/.test(name)
  $('#openPedals').value = wheelBrake ? 'lines' : 'board'
  $('#openPedals').textContent = wheelBrake ? 'Frenos' : 'Pedales'
  $('#openPedals').hidden = inside() || !wheelBrake && !/^(Pedal|R26 \/ (Accelerator|Clutch|Brake)|Clutch cable|Throttle cable|Master pushrod)/.test(name)
  $('#openHub').value = mesh.userData.corner || group.userData.id.toUpperCase()
  $('#openHub').hidden = !['fl','fr'].includes(group.userData.id) && !(mode==='chain' && mesh.userData.corner?.startsWith('F'))
  const solo = visible().length === 1
  $('#isolate').textContent = solo ? 'Ver todo' : 'Aislar grupo'
  controlName($('#isolate'), solo ? 'Ver todo' : 'Aislar grupo ' + label)
  $('#hidePiece').hidden = !piece || !pieces.canHide(group)
  if (innerWidth <= 1150) section.collapse()
  view.invalidate()
}

function hidePiece() {
  if (!selected || $('#hidePiece').hidden) return
  pieces.hide()
  clearSelection()
  visibilityChanged(false)
}

// Ocultar chapa y cabina permite estudiar la mecánica en su posición de montaje.
$('#mechanics').onclick = () => {
  const exterior = ['body','roof','rack','hood','front','tail','left','right','cabin']
  clearSelection()
  pieces.reset()
  for (const g of groups()) g.visible = !exterior.includes(g.userData.id)
  visibilityChanged()
  openPanel(false)
}

// Eje transversal R13 / Bonnet hinges, en metros. La guía R30 indica 58°.
function animateHood(value) {
  const bonnet = groups().find(group => group.userData.id === 'hood')
  const hinge = new Vector3(.378, .775, 0)
  bonnet.rotation.z = -value * 58 * Math.PI / 180
  bonnet.position.copy(hinge).applyQuaternion(bonnet.quaternion).negate().add(hinge)
  view.invalidate()
}

function toggleHood(open) {
  hoodTarget = open ? 1 : 0
  controlName($('#hood'), open ? 'Cerrar capó' : 'Abrir capó')
  setPressed($('#hood'), open)
}

function toggleTail(open) {
  tailTarget = open ? 1 : 0
  controlName($('#tailgate'), open ? 'Cerrar portón y luneta' : 'Abrir portón y luneta')
  setPressed($('#tailgate'), open)
}

function animateDoors(value) {
  for (const group of groups()) {
    const { pivot, angle } = group.userData
    if (!pivot) continue
    const hinge = new Vector3(...pivot)
    group.rotation.y = value * angle
    group.position.copy(hinge).applyQuaternion(group.quaternion).negate().add(hinge)
  }
  view.invalidate()
}

function toggleDoors(open) {
  doorTarget = open ? 1 : 0
  controlName($('#doors'), open ? 'Cerrar puertas' : 'Abrir puertas')
  $('#doors svg').replaceWith(icon(open ? DoorClosed : DoorOpen))
  setPressed($('#doors'), open)
}

let engagementEnd = null
let afterRoll = null
function pause() {
  afterRoll = null
  engagementEnd = null
  playing = false
  $('#play').replaceChildren(icon(Play))
  controlName($('#play'), inside() ? 'Reproducir mecanismos' : 'Reproducir despiece')
}

function separate(t) {
  distance = t
  $('#distance').value = Math.round(t*(inside() ? rigs[mode].span : 100))
  $('#motion output').value = inside() ? 'F' + (rigs[mode].start + Math.round(t*rigs[mode].span)) : Math.round(t*100) + ' %'
  if (inside()) {
    if(mode==='pedals')return pedals.frame(t)
    active.action.time = t * active.animations[0].duration
    active.mixer.update(0)
    if (mode === 'freewheel') manualHubs.update(t,active.scene)
    if (mode === 'chain') chainReadout(active.sync(t))
    if (mode === 'axles') axles.frame(1+Math.round(t*480))
    if (mode === 'transmission') {
      const frame=1+Math.round(t*800)
      driveReadout(frame,active.scene)
      active.trace(frame,$('#powerRoute').getAttribute('aria-pressed')==='true')
    }
    if (mode === 'engine') {
      $('#degrees').textContent = Math.round(t * 720) + '°'
      accessories(active.cycle.parts, cycles+t)
      active.cycle.update(720*t)
      active.gauge.forEach((read, i) => rigBars[i].style.setProperty('--height', read()))
    }
    if (mode === 'cooling') {
      $('#travel').textContent = 'Giro del ventilador  ' + Math.round(720*t) + '°'
    }
    if (active.arm) {
      const angle = active.arm.quaternion.angleTo(active.rest) * 180 / Math.PI
      $('#travel').textContent = 'Barrido  ' + angle.toLocaleString('es-CO', { maximumFractionDigits: 1 }) + '°'
    }
    if (active.probe) {
      const mm = (active.probe.position[active.axis] - active.zero)*1000*(rigs[mode].sign ?? 1)
      $('#travel').textContent = rigs[mode].travel + '  ' + millimeters.format(Math.max(0,mm)) + ' mm'
    }
  } else if (parts()) {
    // La animación del banco original mantiene la primera pose hasta el cuadro 14.
    active.action.time = Math.min(active.animations[0].duration, (13 + 52*t)/24)
    active.mixer.update(0)
  } else {
    // También mover la parrilla desmontada por si se vuelve a montar a mitad del despiece.
    for (const group of active.scene.children) {
      group.position.fromArray(offsetAt(group.userData.id, t))
      for (const branch of group.children) {
        if (branch.name.startsWith(group.userData.id + '_')) branch.position.fromArray(relativeOffsetAt(branch.name, t))
      }
    }
  }
  view.invalidate()
}

function display(gltf) {
  active = gltf
  const car = mode === 'car'
  const hardware = parts()
  if (hardware) hardwareFinish(active.scene)
  if (inside() && !active.systems) active.systems = internalSystems(active.scene)
  if (mode === 'transmission') active.trace ??= traceDrive(active.systems)
  if (mode === 'wipers' && !active.arm) setupWipers(active)
  view.setup(active.scene, hardware || ['thread','oil','air','cooling','fender','piston','combustion','escape','alternador','engine','transmission','axles','chain','freewheel','pedals'].includes(mode), mode)
  if (inside()) view.controls.minDistance = .025
  if ((hardware || inside()) && !active.action) {
    active.mixer = new AnimationMixer(active.scene)
    active.action = active.mixer.clipAction(active.animations[0])
    active.action.setLoop(LoopOnce, 1)
    active.action.clampWhenFinished = true
    active.action.play()
    active.action.paused = true
  }
  if (rigs[mode]?.probe && !active.probe) {
    const id = rigs[mode].probe
    const group = active.systems.find(g => g.userData.id === id)
    let root = group.meshes[0]
    if (mode === 'escape') root = group.meshes.find(m=>m.userData.part==='Escudo superior')
    if (mode === 'combustion') root = group.meshes.find(m=>m.userData.part==='Plato de cierre')
    if (mode === 'starter') root = group.meshes.find(m=>m.userData.part==='Piñón')
    while (root.parent !== active.scene) root = root.parent
    active.probe = root
    active.axis = rigs[mode].axis
    active.zero = root.position[active.axis]
  }
  $('#travel').hidden = !active.probe && !active.arm && mode !== 'cooling'
  if (mode === 'engine') {
    active.engine = active.systems
    active.cycle ??= cycleDisplay(active.engine)
    cycles = 0
    chosenPlug = 1
    active.gauge ??= pistonGauge(active.engine[0], active.animations[0])
    for (const group of active.systems) group.visible = active.engine.includes(group)
  } else groups().forEach(g => { g.visible = true })
  if (car || mode === 'exploded') {
    active.index ??= indexVehicle(active.scene)
    active.paint ??= bodyPaint(active.scene)
    active.guard ??= bullbarPieces(active.index)
    active.spots ??= spotPieces(active.index)
    active.rack ??= active.scene.children.find(g => g.userData.id === 'rack')
    active.withoutRack ??= active.scene.children.filter(g => g !== active.rack)
  }
  pieces = inspection(groups(), active.index)
  config.show(car || mode === 'exploded')
  $('#engineGauge').hidden = mode !== 'engine'
  $('#pedalBench').hidden = mode !== 'pedals'
  $('#hubBench').hidden = mode !== 'freewheel'
  $('#chainBench').hidden = mode !== 'chain'
  $('#axleBench').hidden = mode !== 'axles'
  $('#driveBench').hidden = mode !== 'transmission'
  $('#speed').value = '1'
  setPressed($('#repeat'), mode === 'engine')
  direction = 1
  spin(false)
  pause()
  toggleDoors(false)
  doors = 0
  toggleHood(false)
  hood = 0
  toggleTail(false)
  tail = 0
  if (!hardware && !inside()) {
    active.rear ??= rearOpening(groups().find(group => group.userData.id === 'tail'))
    active.rear(0)
    animateDoors(0)
    animateHood(0)
  }
  $('#panel h2').textContent = hardware ? 'Herrajes de puerta' : 'Sistemas'
  $('#subtitle').hidden = inside() && mode !== 'engine'
  $('#subtitle').innerHTML = hardware ? 'Puerta delantera izquierda' : initialSubtitle
  if (mode === 'engine') $('#subtitle').textContent = 'Motor · 4 tiempos'
  $('#testRig').hidden = !inside() || mode === 'engine'
  if (inside() && mode !== 'engine') $('#testRig').value = mode
  $('#motion label').textContent = ['transmission','axles','chain','freewheel','pedals'].includes(mode) ? 'Ensayo' : mode === 'engine' ? 'Ciclo' : mode === 'starter' ? 'Cámara lenta' : inside() ? 'Movimiento' : 'Separación'
  $('#distance').max = inside() ? rigs[mode].span : 100
  $('#motion').hidden = car
  $('#cameras').hidden = !car
  $('#guide').hidden = hardware || mode === 'starter'
  $('#loader').hidden = true
  $('#viewer').classList.remove('loading')
  $('#viewer').dataset.mode = mode
  setView(0)
  buildPanel()
  if (mode === 'pedals') {
    pedals.open(active,initialPedalView)
    initialPedalView='board'
    separate(0)
    return
  }
  if (mode === 'freewheel') {
    separate(0)
    manualHubs.open(preferredHub)
    return
  }
  if (mode === 'chain') {
    separate(2960/4000)
    view.fit(rigs.chain.eye,false)
    return
  }
  if (mode === 'axles') {
    axles.open(active.animations[0])
    separate(120/480)
    return
  }
  separate(0)
  if (mode === 'engine' && !reduced.matches) startPlayback(1)
  if (mode === 'exploded') {
    if (reduced.matches) separate(.78)
    else startPlayback(1)
  }
  view.ground(mode === 'exploded' || inside())
  if (mode === 'starter') {
    // Centrar la toma en el engrane. Encuadrar recupera el volante entero.
    const center = active.probe.getWorldPosition(new Vector3())
    center.add(new Vector3(.012,-.005,.011))
    view.detail(rigs.starter.eye, center, small.matches ? .245 : .145)
    return
  }
  // Encuadrar el despiece completo antes de volver a la posición inicial.
  if (mode === 'piston' || mode === 'escape' || mode === 'alternador') {
    separate((mode === 'piston' ? 111 : 120) / rigs[mode].span)
    if (mode === 'alternador') view.rememberExpanded()
    view.fit(rigs[mode].eye, false)
    separate(0)
    return
  }
  view.fit(hardware ? bench : mode === 'exploded' ? [-.6,.5,1] : inside() ? rigs[mode].eye : cameras[0][1], false)
}

async function load(next) {
  trail?.stop()
  if(mode==='axles') axles.reset()
  const token = ++request
  config.show(false)
  if (active) {
    clearSelection()
    pieces.reset()
    section.close()
  }
  active = null
  mode = next
  openPanel(false)
  needsFrame = false
  const file = parts() || inside() ? mode : 'sj413q'
  $$('nav button').forEach(el => setPressed(el, el.dataset.mode === (inside() && mode !== 'engine' ? 'internals' : mode)))
  $('#viewer').classList.add('loading')
  $('#loader').hidden = false
  $('#loader span').textContent = parts() ? 'Cargando herrajes…' : inside() ? 'Cargando mecanismos…' : 'Cargando el SJ413Q…'
  $('#loader button').hidden = true
  $('progress').hidden = false
  $('progress').removeAttribute('value')
  try {
    function model(name) {
      if (!cache.has(name)) cache.set(name,loader.loadAsync(asset('model/' + (name==='transmission'?'caja64':name==='pedals'?'frenos68':name) + '.glb'), event=>{
        if(mode === next && name===file && event.total)$('progress').value=event.loaded/event.total
      }).catch(error=>{cache.delete(name);throw error}))
      return cache.get(name)
    }
    if(file==='chain' && !cache.has('powertrain')){
      const inputs=['chain','engine','transmission','sj413q','freewheel'].map(model)
      cache.set('powertrain',Promise.all(inputs).then(parts=>powertrain(...parts))
        .catch(error=>{cache.delete('powertrain');throw error}))
    }
    if(file==='freewheel' && !cache.has('manualHubs')){
      cache.set('manualHubs',Promise.all([model('freewheel'),model('sj413q')]).then(([raw,vehicle])=>{
        const scene=raw.scene.clone(true)
        addTyres(scene,vehicle)
        return {scene,animations:raw.animations}
      }).catch(error=>{cache.delete('manualHubs');throw error}))
    }
    const [gltf, skylight, arches] = file === 'sj413q'
      ? await Promise.all([model(file), skyData, model('aletines')])
      : [await (file === 'chain' ? cache.get('powertrain') :
          file === 'freewheel' ? cache.get('manualHubs') : model(file))]
    if (file === 'sj413q' && !circuitViewer) {
      // Instantánea armada antes de aplicar las aperturas o el despiece.
      const original = gltf.scene.clone()
      gltf.finish = vehicleFinish(gltf.scene, skylight)
      gltf.index = indexVehicle(gltf.scene)
      gltf.flares = mountFlares(gltf, arches.scene)
      circuitViewer = wireViewer(original)
      lamps = lampControls(gltf.scene, () => view.invalidate(), clearSelection, reduced)
      $('#electric').disabled = false
      $('#electric').onclick = circuitViewer
    }
    if (token === request) display(gltf)
  } catch (error) {
    cache.delete(file)
    if (token !== request) return
    console.error(error)
    $('#loader span').textContent = 'No se pudo cargar el modelo. Comprueba tu conexión.'
    $('progress').hidden = true
    $('#loader button').hidden = false
  }
}

function startPlayback(sign) {
  direction = sign
  playing = true
  $('#play').replaceChildren(icon(Pause))
  controlName($('#play'), inside() ? 'Pausar mecanismos' : 'Pausar despiece')
}

function loop(now) {
  const dt = Math.min(.075, (now - lastFrame)/1000)
  lastFrame = now
  if (active) {
    if (mode === 'car' && hood !== hoodTarget) {
      hood = reduced.matches ? hoodTarget : Math.max(0, Math.min(1, hood + (hoodTarget ? dt : -dt)*.91))
      animateHood(hood*hood*(3-2*hood))
      needsFrame = true
    }
    if (mode === 'car' && tail !== tailTarget) {
      const step = dt * 24/42
      tail = reduced.matches ? tailTarget : Math.max(0, Math.min(1, tail + (tailTarget ? step : -step)))
      active.rear(tail, tailTarget === 0)
      view.invalidate()
      needsFrame = true
    }
    if (mode === 'car' && doors !== doorTarget) {
      doors = reduced.matches ? doorTarget : Math.max(0, Math.min(1, doors + (doorTarget ? dt : -dt)*1.1))
      animateDoors(doors*doors*(3-2*doors))
      if (doors === doorTarget && visible().length === groups().length) view.ground(false)
      needsFrame = true
    }
    if (playing) {
      const duration = parts() ? 52/24 : inside() ? rigs[mode].seconds : 3.5
      const next = advance(distance, direction, dt * Number($('#speed').value) / duration,
        engagementEnd === null && $('#repeat').getAttribute('aria-pressed') === 'true', ['engine','transmission','axles','chain','freewheel','pedals'].includes(mode))
      if (mode === 'engine' && !next.stop && direction*(next.t-distance)<0) cycles += direction
      direction = next.direction
      const engaged = engagementEnd !== null && next.t >= engagementEnd
      separate(engaged ? engagementEnd : next.t)
      if (next.stop || engaged) {
        const resume = afterRoll
        pause()
        resume?.()
        if (parts()) view.ground(visible().length !== groups().length)
      }
      needsFrame = !inside() || ['thread','oil','air','fender'].includes(mode)
    }
    const poseChanged = mode === 'car' && needsFrame
    if (needsFrame && !trail.active) {
      view.fit(null, false)
      section.reframe()
      needsFrame = false
    }
    if (mode === 'car' || mode === 'exploded') lamps?.tick(now)
    if(mode==='pedals')pedals.tick(dt)
    if(mode==='axles' && axles.tick(dt,reduced.matches)) view.invalidate()
    section.tick(dt)
    active.finish?.pose(mode === 'car' && !section.enabled && !pieces.hidden.size &&
      visible().length === groups().length, Math.max(hood, tail, doors))
    if (trail.active) {
      needsFrame = false
      trail.tick(dt)
    } else view.draw(dt, poseChanged)
  }
  requestAnimationFrame(loop)
}

$$('nav button').forEach(el => { el.onclick = () => load(el.dataset.mode) })
$$('#lamp-views button').forEach(button => {
  button.onclick = () => {
    // Blanco, dirección de la cámara y encuadre mínimo para cada detalle.
    const [target,eye,width,height] = {
      nose:[[-.63,.432,0],[-1,.16,.035],1.84,1.08],
      head:[[-.52,.492,.535],[-1,.12,.2],.39,.42],
      pod:[[-.71,.418,.121],[-1,.23,.32],.22,.21],
    }[button.dataset.closeup]
    spin(false)
    clearSelection()
    setView(-1)
    const aspect = canvas.clientWidth/canvas.clientHeight
    const distance = Math.max(width/aspect, height)/(2*Math.tan(Math.PI/12))
    $('#viewer').classList.add('optics-detail')
    view.detail(eye,new Vector3(...target),distance)
    lamps.close()
  }
})
$('#testRig').onchange = event => load(event.target.value)
$('#loader button').onclick = () => load(mode)
$('#tailgate').onclick = () => {
  // Desde el frente la carrocería oculta el portón. Respetar las vistas laterales y traseras.
  const { object, target } = view.controls
  if (!trail.active && !tailTarget && object.position.x < target.x - .05) {
    spin(false)
    setView(-1)
    view.fit([1,.34,.53], false)
  }
  toggleTail(!tailTarget)
}
$('#hood').onclick = () => toggleHood(!hoodTarget)
$('#doors').onclick = () => toggleDoors(!doorTarget)
$('#near').onclick = () => view.zoom(.8)
$('#far').onclick = () => view.zoom(1.25)
$('#fit').onclick = () => {
  $('#viewer').classList.remove('optics-detail')
  view.fit()
}
$('#spin').onclick = () => {
  spin(!view.controls.autoRotate)
  setView(-1)
}
$('#grid').onclick = () => {
  setPressed($('#grid'), view.grid.visible = !view.grid.visible)
  view.invalidate()
}
$('#restore').onclick = $('#showAll').onclick = () => isolate(null)
$('#systems').onclick = () => openPanel($('#panel').hidden)
$('#closePanel').onclick = () => { openPanel(false); $('#systems').focus() }
$('#isolate').onclick = () => isolate(visible().length === 1 ? null : selected)
$('#clear').onclick = clearSelection
let preferredHub='FL'
let initialPedalView='board'
$('#openPedals').onclick=()=>{
  initialPedalView=$('#openPedals').value
  load('pedals')
}
$('#openHub').onclick = ()=>{
  preferredHub=$('#openHub').value==='FR'?'FR':'FL'
  load('freewheel')
}
$('#hidePiece').onclick = hidePiece
$('#undoHidden').onclick = () => {
  clearSelection()
  pieces.undo()
  if (active.configuration?.rack === false) active.rack.visible = false
  visibilityChanged(false)
}
$('#lamps').addEventListener('click', () => { config.close(); section.collapse() })
$('#repeat').onclick = e => setPressed(e.currentTarget, e.currentTarget.getAttribute('aria-pressed') !== 'true')
function scrub(by = 0) {
  const slider = $('#distance')
  if (by) slider.value = slider.valueAsNumber + by
  pause()
  separate(slider.valueAsNumber / Number(slider.max))
  needsFrame = !inside() || ['thread','oil','air','fender'].includes(mode)
  if (by && parts()) view.ground(visible().length !== groups().length)
}
$('#engage').onclick = () => {
  const {span} = rigs.transmission
  const {start, engaged} = trialAt(1+Math.round(distance*span))
  // En baja también se observa el cruce lateral al terminar 4H.
  separate((start===641 ? 631 : start-1)/span)
  engagementEnd = (engaged-1)/span
  startPlayback(1)
}
$('#powerRoute').onclick = event=>{
  const button=event.currentTarget
  const show=button.getAttribute('aria-pressed')!=='true'
  setPressed(button,show)
  active.trace(1+Math.round(distance*800),show)
  view.invalidate()
}
const pedals=pedalPanel(pause,({show,eye,cabin})=>{
  section.close()
  clearSelection()
  pieces.reset()
  for(const g of groups())for(const mesh of g.meshes)mesh.visible=show(mesh.userData)
  // Encuadrar el área de los pies sin que la longitud del piso aleje la cámara.
  const floor=cabin && groups().find(g=>g.userData.id==='foot66')
  if(floor)floor.visible=false
  view.fit(eye,false)
  if(floor)floor.visible=true
  visibilityChanged(false)
},()=>view.invalidate(),reduced)
const manualHubs=hubPanel((from,to,resume)=>{
  pause()
  direction=1
  separate((reduced.matches && !resume && to-from<=60?to:from)/480)
  if(distance<to/480){
    engagementEnd=to/480
    afterRoll=resume
    startPlayback(1)
  }else resume?.()
},({show,eye})=>{
  section.close()
  clearSelection()
  pieces.reset()
  for(const g of groups())for(const mesh of g.meshes)mesh.visible=show(mesh.userData)
  visibilityChanged(false)
  view.fit(eye,false)
})
const chainReadout=chainPanel((step,play)=>{
  pause()
  direction=1
  separate((play && step===2800 ? 2765 : step)/4000)
  if(play){
    engagementEnd=(step+399)/4000
    startPlayback(1)
  }
},detail=>{
  section.close()
  clearSelection()
  pieces.reset()
  const scopes={
    cycle:[['pistons','valves','spark53','timing','distributor53'],[-.28,.38,1]],
    valves:[['valves','pistons'],[-.17,.24,1]],
    timing:[['timing','accessory53','charging53'],[-1,.14,.23]],
    clutch:[['clutch56','release56'],[1,.35,.64]],
    box:[['gear56','select56','manual57'],[-.22,.48,1]],
    range:[['transfer56','range57'],[-.65,.33,-1]],
    axle:[['front56','rear56','half56','prop56','wheels61','hubBody','hubCam','hubAxle','hubSpring','hubRing'],[-.44,1,.75]],
    hubs:[['hubCam','hubSpring','hubAxle','hubRing'],[1,.34,-.35]],
    all:[null,rigs.chain.eye]
  }
  const [ids,eye]=scopes[detail]
  for(const group of groups()){
    group.visible=!ids||ids.includes(group.userData.id)
    if(detail==='hubs' && group.visible)for(const m of group.meshes)
      m.visible=m.userData.corner==='FL'
  }
  visibilityChanged(false)
  view.fit(eye,false)
})
const axles = axlePanel((step,play)=>{
  pause()
  direction=1
  separate(step/480)
  if(play) {
    engagementEnd=(step+79)/480
    startPlayback(1)
  }
},({show,eye,withdraw})=>{
  section.close()
  clearSelection()
  pieces.reset()
  let tip
  for(const g of groups()) for(const mesh of g.meshes) {
    mesh.visible=show(mesh.userData)
    if(withdraw && mesh.visible && mesh.userData.family==='shaft'){
      tip=mesh
      tip.position.z=-.036
    }
  }
  visibilityChanged(false)
  view.fit(eye,false)
  axles.frame(1+Math.round(distance*480))
  return tip
})
const driveReadout = transmissionPanel(frame=>{
  pause()
  direction = 1
  separate((frame-1)/800)
}, detail=>{
  section.close()
  clearSelection()
  pieces.reset()
  const scopes = {
    needles: [['gear56'],[-.36,.46,1]],
    double: [['transfer56'],[.42,.54,1]],
    synchro: [['gear56','select56'],[.43,.19,1]],
    shifts: [['manual57','gear56','select56'],[.47,.39,1]],
    range: [['range57','transfer56'],[.55,.38,-1]],
    lock: [['select56'],[.12,1,.25]],
    clutch: [['clutch56','release56'],[1,.35,.64]],
    disc: [['clutch56'],[1,.26,.46]],
    gear: [['gear56','select56'],[-.22,.48,1]],
    low: [['transfer56'],[-.65,.33,-1]],
    prop: [['prop56'],[-.47,.86,1]],
    shafts: [['front56','rear56','half56'],[-.32,1,.64]],
    front: [['front56'],[.69,.38,1]],
    axle: [['rear56'],[-.69,.38,-1]],
    all: [null,rigs.transmission.eye],
  }
  const [keys,eye]=scopes[detail]
  for (const group of groups()) group.visible=!keys || keys.includes(group.userData.id)
  const filter={
    needles:/^(Punta piloto|Aguja |Aro |Eje secundario)/,
    double:/^(Perno fijo|Aguja doble|Aro doble|Arandela de empuje|Placa de retención|Intermedio doble)/,
    synchro:/^(Núcleo 12|Dientes de acople 12|Dientes del manguito 12|Estriado 12|Anillo de bloqueo 12|Cono 12|Collar 12|Conducida [12]|Horquilla 12)/
  }[detail]
  if(filter) for(const group of groups())if(keys.includes(group.userData.id)){
    for(const mesh of group.meshes)mesh.visible=filter.test(mesh.userData.part)
  }
  if (detail==='lock') {
    for(const m of groups().find(g=>g.userData.id==='select56').meshes)
      m.visible=/^(Selector |Casquillo |Labio |Base de cuna |Guía |Bola |Resorte |Tapón |Pasador )/.test(m.userData.part)
  }
  if (detail==='disc') {
    const carrier=groups().find(g=>g.userData.id==='clutch56')
    for (const m of carrier.meshes) {
      m.visible = m.userData.part!=='Plato de presión' && !/volante|fricción|Corona de arranque/i.test(m.userData.part)
    }
  }
  visibilityChanged(false)
  view.fit(eye,false)
})
function motorStep(angle) {
  pause()
  section.close()
  clearSelection()
  cycles = 0
  separate(angle/720)
  direction = 1
}
for (const button of $$('#ignitions button')) button.onclick = () => {
  chosenPlug = Number(button.value)
  motorStep(ignitionAngle(chosenPlug))
  isolate(null)
  view.fit(rigs.engine.eye, false)
}
$('#alignMarks').onclick = () => {
  chosenPlug = 4
  motorStep(360)
  isolate(groups().find(g=>g.userData.id==='timing'))
  view.fit([-1,.015,.005],false)
}
$('#detailSpark').onclick = () => {
  const firing = $('#ignitions .firing')
  if (firing) chosenPlug = Number(firing.value)
  motorStep(ignitionAngle(chosenPlug))
  isolate(groups().find(g=>g.userData.id==='spark53'))
  const gap = active.cycle.parts.get('Arco '+chosenPlug).getWorldPosition(new Vector3())
  view.controls.minDistance = .004
  view.detail([.09,-1.24,1],gap,.013)
}
$('#fullEngine').onclick = () => {
  pause()
  section.close()
  clearSelection()
  isolate(null)
  view.controls.minDistance = .025
  view.fit(rigs.engine.eye,false)
}
$('#previousFrame').onclick = () => scrub(-1)
$('#nextFrame').onclick = () => scrub(1)
$('#distance').oninput = () => scrub()
$('#distance').onchange = () => { if (parts()) view.ground(visible().length !== groups().length) }
$('#play').onclick = () => {
  if (playing) return pause()
  if (['engine','transmission','axles','chain','freewheel','pedals'].includes(mode) && distance === 1) separate(0)
  startPlayback(distance === 1 ? -1 : distance === 0 ? 1 : direction)
}
$('#help').onclick = () => $('#info').showModal()
if (!document.fullscreenEnabled) $('#fullscreen').hidden = true
$('#fullscreen').onclick = async () => {
  if (document.fullscreenElement) await document.exitFullscreen()
  else await document.documentElement.requestFullscreen()
}
document.addEventListener('fullscreenchange', () => {
  const full = Boolean(document.fullscreenElement)
  $('#fullscreen').replaceChildren(icon(full ? Minimize : Maximize))
  controlName($('#fullscreen'), full ? 'Salir de pantalla completa' : 'Pantalla completa')
})
canvas.addEventListener('pointerdown', e => {
  if (trail?.active) return
  pointerDown = e.button === 0 && e.isPrimary ? [e.clientX, e.clientY] : null
  openPanel(false)
})
canvas.addEventListener('pointerup', e => {
  if (trail?.active || !active || !pointerDown) return
  if (Math.hypot(e.clientX-pointerDown[0],e.clientY-pointerDown[1]) < 5) {
    const hit = view.pick(e)
    config.close()
    inspect(hit)
  }
  pointerDown = null
})
document.addEventListener('keydown', e => {
  if (!active || document.querySelector('dialog[open]') || e.metaKey || e.ctrlKey || e.altKey) return
  if (trail.active) {
    if (e.key === 'Escape') $('#trailClose').click()
    if (e.code === 'Space' && !e.repeat && !e.target.closest('button, select, input')) {
      e.preventDefault()
      $('#trailPlay').click()
    }
    return
  }
  if (!e.repeat && !e.target.matches('select, input:not([type=range])')) {
    if (e.key.toLowerCase() === 'h') hidePiece()
    if (e.key.toLowerCase() === 'c') section.enabled ? section.close() : $('#section').click()
  }
  if (e.key === 'Escape') {
    if (config.opened) $('#configClose').click()
    else if (!$('#lamp-panel').hidden) lamps.close()
    else if (!$('#panel').hidden) openPanel(false)
    else if (selected) clearSelection()
    else if (section.enabled) section.close()
    else isolate(null)
  }
})
canvas.addEventListener('keydown', e => {
  if (!active || trail.active) return
  const step = .14
  const shortcuts = {
    ArrowLeft: () => view.rotate(-step,0), ArrowRight: () => view.rotate(step,0),
    ArrowUp: () => view.rotate(0,-step), ArrowDown: () => view.rotate(0,step),
    '+': () => view.zoom(.8), '=': () => view.zoom(.8), '-': () => view.zoom(1.25),
    Home: () => view.fit(),
  }
  if (shortcuts[e.key]) {
    e.preventDefault()
    spin(false)
    setView(-1)
    shortcuts[e.key]()
  }
})

let lastFrame = performance.now()
try {
  view = studio(canvas, () => { spin(false); setView(-1) }, $('#sectionPanel'), $('#configPanel'), asset)
  trail = trailPanel(view)
  $('#trailStart').onclick = () => {
    config.close()
    openPanel(false)
    clearSelection()
    section.close()
    spin(false)
    trail.start(active)
  }
  $('#trailClose').onclick = () => {
    trail.stop()
    view.ground(visible().length !== groups().length)
    $('#trailStart').focus({preventScroll:true})
  }
  section = sectionControls(view, () => {
    config.close()
    openPanel(false)
    clearSelection()
  }, direction => {
    spin(false)
    setView(-1)
    view.fit(direction)
  })
  load('car')
  requestAnimationFrame(loop)
} catch (error) {
  console.error(error)
  $('#viewer').classList.add('loading')
  $('progress').hidden = true
  $('#loader span').textContent = 'Se necesita WebGL 2. Activa la aceleración gráfica del navegador y vuelve a cargar la página.'
  $$('nav button').forEach(button => { button.disabled = true })
}
