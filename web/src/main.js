import { AnimationMixer, LoopOnce, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import {
  createIcons, createElement, Box, Layers, Cog, Bolt, Zap, Lightbulb, CircleHelp, Maximize, Minimize,
  ListTree, ChevronDown, Plus, Minus, CarFront, Scan, Grid3x3, Rotate3d, Mouse,
  DoorOpen, DoorClosed, PanelRightOpen, X, RotateCcw, Play, Pause, Eye, EyeOff, Focus,
  Slice, ArrowLeftRight, Crosshair, BetweenVerticalStart, Undo2, Gauge, StepBack, StepForward, Repeat,
} from 'lucide'
import { indexVehicle, inspection } from './pieces.js'
import { sectionControls } from './section.js'
import { advance, engineLabel, pistonGauge } from './engine.js'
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
const asset = path => embedded[path] || './' + path
const initialSubtitle = $('#subtitle').innerHTML
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const small = matchMedia('(max-width:760px)')
const icon = (symbol) => createElement(symbol, { 'aria-hidden': 'true' })
createIcons({ icons: { Slice, ArrowLeftRight, Crosshair, BetweenVerticalStart, Undo2,
  Gauge, StepBack, StepForward, Repeat, EyeOff, Box, Layers, Cog, Bolt, Zap, Lightbulb, CircleHelp, Maximize, ListTree, ChevronDown, Plus, Minus,
  CarFront, Scan, Grid3x3, Rotate3d, Mouse, DoorOpen, PanelRightOpen, X, RotateCcw, Play }, attrs: { 'aria-hidden': 'true' } })

let view, active, mode, request = 0, selected, pieces, section, pointerDown
let distance = 0, doors = 0, doorTarget = 0, hood = 0, hoodTarget = 0, playing = false, direction = 1
let tail = 0, tailTarget = 0
let needsFrame = false
const parts = () => mode === 'parts'
const rigBars = $$('#pistons span')
const rigs = {
  engine: { start: 31, span: 120, seconds: 5, eye: [-.48,.27,1] },
  internals: { start: 31, span: 120, seconds: 5, eye: [-.35,.55,1] },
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
const groups = () => mode === 'engine' ? active.engine : inside() ? active.systems : active.scene.children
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

function openPanel(show) {
  lamps?.close()
  if (show) section.collapse()
  $('#systems').setAttribute('aria-expanded', String(show))
  $('#panel').hidden = !show
  if (show) $('#closePanel').focus({ preventScroll: true })
}

function syncPanel() {
  const shown = visible()
  const count = shown.length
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

function pause() {
  playing = false
  $('#play').replaceChildren(icon(Play))
  controlName($('#play'), inside() ? 'Reproducir mecanismos' : 'Reproducir despiece')
}

function separate(t) {
  distance = t
  $('#distance').value = Math.round(t*(inside() ? rigs[mode].span : 100))
  $('#motion output').value = inside() ? 'F' + (rigs[mode].start + Math.round(t*rigs[mode].span)) : Math.round(t*100) + ' %'
  if (inside()) {
    active.action.time = t * active.animations[0].duration
    active.mixer.update(0)
    if (mode === 'engine') {
      $('#degrees').textContent = Math.round(t * 720) + '°'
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
    for (const group of groups()) {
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
  if (mode === 'wipers' && !active.arm) setupWipers(active)
  view.setup(active.scene, hardware || ['thread','oil','air','cooling','fender','piston','combustion'].includes(mode), mode)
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
    if (mode === 'combustion') root = group.meshes.find(m=>m.userData.part==='Plato de cierre')
    if (mode === 'starter') root = group.meshes.find(m=>m.userData.part==='Piñón')
    while (root.parent !== active.scene) root = root.parent
    active.probe = root
    active.axis = rigs[mode].axis
    active.zero = root.position[active.axis]
  }
  $('#travel').hidden = !active.probe && !active.arm && mode !== 'cooling'
  if (mode === 'engine') {
    active.engine ??= active.systems.filter(g => ['pistons','valves','timing'].includes(g.userData.id))
    active.gauge ??= pistonGauge(active.engine[0], active.animations[0])
    for (const group of active.systems) group.visible = active.engine.includes(group)
  } else groups().forEach(g => { g.visible = true })
  if (car || mode === 'exploded') active.index ??= indexVehicle(active.scene)
  pieces = inspection(groups(), active.index)
  $('#engineGauge').hidden = mode !== 'engine'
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
  if (mode === 'engine') $('#subtitle').textContent = 'Motor · 4 cilindros'
  $('#testRig').hidden = !inside() || mode === 'engine'
  if (inside() && mode !== 'engine') $('#testRig').value = mode
  $('#motion label').textContent = mode === 'engine' ? 'Ciclo' : mode === 'starter' ? 'Cámara lenta' : inside() ? 'Movimiento' : 'Separación'
  $('#distance').max = inside() ? rigs[mode].span : 100
  $('#motion').hidden = car
  $('#cameras').hidden = !car
  $('#guide').hidden = hardware || mode === 'starter'
  $('#loader').hidden = true
  $('#viewer').classList.remove('loading')
  $('#viewer').dataset.mode = mode
  setView(0)
  buildPanel()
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
  // Reservar el espacio de los aros y el bulón durante toda la extracción.
  if (mode === 'piston') {
    separate(111 / rigs.piston.span)
    view.fit(rigs.piston.eye, false)
    separate(0)
    return
  }
  view.fit(hardware ? bench : mode === 'exploded' ? [-.6,.5,1] : inside() ? rigs[mode].eye : cameras[0][1], false)
}

async function load(next) {
  const token = ++request
  if (active) {
    clearSelection()
    pieces.reset()
    section.close()
  }
  active = null
  mode = next
  openPanel(false)
  needsFrame = false
  const file = mode === 'engine' ? 'internals' : parts() || inside() ? mode : 'sj413q'
  $$('nav button').forEach(el => setPressed(el, el.dataset.mode === (inside() && mode !== 'engine' ? 'internals' : mode)))
  $('#viewer').classList.add('loading')
  $('#loader').hidden = false
  $('#loader span').textContent = parts() ? 'Cargando herrajes…' : inside() ? 'Cargando mecanismos…' : 'Cargando el SJ413Q…'
  $('#loader button').hidden = true
  $('progress').hidden = false
  $('progress').removeAttribute('value')
  try {
    if (!cache.has(file)) cache.set(file, loader.loadAsync(asset('model/' + file + '.glb'), event => {
      if (mode === next && event.total) $('progress').value = event.loaded / event.total
    }))
    const gltf = await cache.get(file)
    if (file === 'sj413q' && !circuitViewer) {
      // Instantánea armada antes de aplicar las aperturas o el despiece.
      circuitViewer = wireViewer(gltf.scene.clone())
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
        $('#repeat').getAttribute('aria-pressed') === 'true', mode === 'engine')
      direction = next.direction
      separate(next.t)
      if (next.stop) {
        pause()
        if (parts()) view.ground(visible().length !== groups().length)
      }
      needsFrame = !inside() || ['thread','oil','air','fender'].includes(mode)
    }
    if (needsFrame) {
      view.fit(null, false)
      section.reframe()
      needsFrame = false
    }
    if (mode === 'car' || mode === 'exploded') lamps?.tick(now)
    section.tick(dt)
    view.draw(dt)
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
  if (!tailTarget && object.position.x < target.x - .05) {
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
$('#hidePiece').onclick = hidePiece
$('#undoHidden').onclick = () => {
  clearSelection()
  pieces.undo()
  visibilityChanged(false)
}
$('#lamps').addEventListener('click', () => section.collapse())
$('#repeat').onclick = e => setPressed(e.currentTarget, e.currentTarget.getAttribute('aria-pressed') !== 'true')
function scrub(by = 0) {
  const slider = $('#distance')
  if (by) slider.value = slider.valueAsNumber + by
  pause()
  separate(slider.valueAsNumber / Number(slider.max))
  needsFrame = !inside() || ['thread','oil','air','fender'].includes(mode)
  if (by && parts()) view.ground(visible().length !== groups().length)
}
$('#previousFrame').onclick = () => scrub(-1)
$('#nextFrame').onclick = () => scrub(1)
$('#distance').oninput = () => scrub()
$('#distance').onchange = () => { if (parts()) view.ground(visible().length !== groups().length) }
$('#play').onclick = () => {
  if (playing) return pause()
  if (mode === 'engine' && distance === 1) separate(0)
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
  pointerDown = e.button === 0 && e.isPrimary ? [e.clientX, e.clientY] : null
  openPanel(false)
})
canvas.addEventListener('pointerup', e => {
  if (!active || !pointerDown) return
  if (Math.hypot(e.clientX-pointerDown[0],e.clientY-pointerDown[1]) < 5) inspect(view.pick(e))
  pointerDown = null
})
document.addEventListener('keydown', e => {
  if (!active || $('#info').open || $('#wiring').open || e.metaKey || e.ctrlKey || e.altKey) return
  if (!e.repeat && !e.target.matches('select, input:not([type=range])')) {
    if (e.key.toLowerCase() === 'h') hidePiece()
    if (e.key.toLowerCase() === 'c') section.enabled ? section.close() : $('#section').click()
  }
  if (e.key === 'Escape') {
    if (!$('#lamp-panel').hidden) lamps.close()
    else if (!$('#panel').hidden) openPanel(false)
    else if (selected) clearSelection()
    else if (section.enabled) section.close()
    else isolate(null)
  }
})
canvas.addEventListener('keydown', e => {
  if (!active) return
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
  view = studio(canvas, () => { spin(false); setView(-1) }, $('#sectionPanel'))
  section = sectionControls(view, () => {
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
