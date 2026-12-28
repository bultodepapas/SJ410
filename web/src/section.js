import { Plane, Vector3 } from 'three'
import { createElement, Play, Pause } from 'lucide'

// En glTF el frontal está en -X, el costado izquierdo en +Z y el techo en +Y.
// La posición siempre se mide desde el mismo extremo, aun al invertir la vista.
export const axes = {
  x: { from: 'Frente', to: 'Parte trasera', sign: 1 },
  z: { from: 'Izquierda', to: 'Derecha', sign: -1 },
  y: { from: 'Arriba', to: 'Abajo', sign: -1 },
}

export function sectionPlanes(box, axis, position, flipped, width = 0) {
  const sign = axes[axis].sign
  const length = box.max[axis] - box.min[axis]
  const origin = sign > 0 ? box.min[axis] : box.max[axis]
  const direction = new Vector3()
  direction[axis] = sign
  const half = width / 2
  // En franja, ambos extremos conservan el espesor completo.
  const center = origin * sign + length * (half + (1 - width) * position)
  const plane = new Plane(direction, -center)
  if (!width) return [flipped ? plane.negate() : plane]
  const opposite = plane.clone().negate()
  plane.constant += half * length
  opposite.constant += half * length
  return [plane, opposite]
}

// Resaltar solo las aristas recién cortadas, también en mallas abiertas.
// fwidth mantiene el trazo en píxeles al acercarse al mecanismo.
const edge = `
  #if NUM_CLIPPING_PLANES > 0
    float edgeDistance = 100.;
    for (int j = 0; j < NUM_CLIPPING_PLANES; j++) {
      vec4 p = clippingPlanes[j];
      float d = p.w - dot(vClipPosition, p.xyz);
      edgeDistance = min(edgeDistance, d / clamp(fwidth(d), 1e-7, .0015 / gl_FragCoord.w));
    }
    float band = 1. - smoothstep(.35, 1.35, edgeDistance);
    gl_FragColor = mix(gl_FragColor, vec4(1., .36, .085, 1.), band);
  #endif
`

const prepared = new WeakSet()
export function sectionEdges(material) {
  if (prepared.has(material)) return
  prepared.add(material)
  const compile = material.onBeforeCompile
  const key = material.customProgramCacheKey()
  material.customProgramCacheKey = () => key + '/section'
  material.onBeforeCompile = function (shader, renderer) {
    compile.call(this, shader, renderer)
    shader.fragmentShader = shader.fragmentShader.replace('#include <colorspace_fragment>', '#include <colorspace_fragment>\n' + edge)
  }
  material.needsUpdate = true
}

export function sectionControls(view, onOpen, orient) {
  const el = id => document.getElementById(id)
  const canvas = el('stage')
  const trigger = el('section'), panel = el('sectionPanel')
  const slider = el('sectionPosition'), width = el('sectionWidth')
  const axisButtons = [...panel.querySelectorAll('[data-axis]')]
  const pressed = (button, value) => button.setAttribute('aria-pressed', String(value))
  const number = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 1 })
  let box, axis = 'z', flipped = false, slice = false, sweeping = false, hatched = false, sign = 1
  function render() {
    const t = slider.valueAsNumber / 1000
    const thickness = slice ? width.valueAsNumber / 100 : 0
    const length = (box.max[axis] - box.min[axis]) * 1000
    const percent = number.format(t * 100) + ' %'
    trigger.querySelector('span').textContent = 'Corte · ' + percent
    el('sectionValue').textContent = percent
    slider.setAttribute('aria-valuetext', percent)
    el('widthValue').textContent = number.format(length * thickness) + ' mm'
    width.setAttribute('aria-valuetext', el('widthValue').textContent)
    view.clip(sectionPlanes(box, axis, t, flipped, thickness), hatched)
  }
  function sync() {
    for (const button of axisButtons) pressed(button, button.dataset.axis === axis)
    el('sectionFrom').textContent = axes[axis].from
    el('sectionTo').textContent = axes[axis].to
    pressed(el('flipSection'), flipped)
    el('flipSection').disabled = slice
    pressed(el('slice'), slice)
    pressed(el('hatch'), hatched)
    el('widthRow').hidden = !slice
    render()
  }
  function sweep(on) {
    sweeping = on
    const button = el('sweep')
    button.replaceChildren(createElement(on ? Pause : Play, { 'aria-hidden': 'true' }))
    button.title = on ? 'Pausar barrido' : 'Recorrer el corte'
    button.setAttribute('aria-label', button.title)
  }
  function collapse() {
    panel.hidden = true
    trigger.setAttribute('aria-expanded', 'false')
  }
  function close() {
    collapse()
    sweep(false)
    box = null
    view.clip([])
    pressed(trigger, false)
    trigger.querySelector('span').textContent = 'Corte 3D'
  }
  trigger.onclick = () => {
    if (!panel.hidden) return collapse()
    onOpen()
    if (!box) {
      box = view.bounds()
      axis = 'z'
      flipped = slice = hatched = false
      sign = 1
      slider.value = 500
      width.value = 15
    }
    pressed(trigger, true)
    trigger.setAttribute('aria-expanded', 'true')
    panel.hidden = false
    sync()
    if (trigger.matches(':focus-visible')) slider.focus({ preventScroll: true })
  }
  el('endSection').onclick = () => { close(); trigger.focus() }
  el('collapseSection').onclick = () => { collapse(); trigger.focus() }
  el('sweep').onclick = () => sweep(!sweeping)
  slider.oninput = () => { if (sweeping) sweep(false); render() }
  width.oninput = render
  el('centerSection').onclick = () => { slider.value = 500; slider.oninput() }
  el('slice').onclick = () => { slice = !slice; flipped = false; sync() }
  el('hatch').onclick = () => { hatched = !hatched; sync() }
  el('flipSection').onclick = () => { flipped = !flipped; sync() }
  el('faceSection').onclick = () => {
    const side = axes[axis].sign * (flipped ? 1 : -1)
    orient(axis === 'x' ? [side, 0, 0] : axis === 'y' ? [0, side, .0001] : [0, 0, side])
  }
  for (const button of axisButtons) button.onclick = () => {
    axis = button.dataset.axis
    flipped = false
    sync()
  }
  // Arrastrar en la dirección proyectada del eje. Visto de frente, recorrer
  // horizontalmente la pantalla cuando el eje apunta a la cámara.
  let drag
  canvas.addEventListener('pointerdown', event => {
    if (!box || !event.shiftKey || !event.isPrimary || event.button !== 0) return
    event.stopImmediatePropagation()
    canvas.setPointerCapture(event.pointerId)
    const camera = view.controls.object
    const a = box.getCenter(new Vector3()), b = a.clone()
    a[axis] = box.min[axis]
    b[axis] = box.max[axis]
    const delta = b.project(camera).sub(a.project(camera)).multiplyScalar(axes[axis].sign / 2)
    let dx = delta.x * canvas.clientWidth, dy = -delta.y * canvas.clientHeight
    if (Math.hypot(dx,dy) < 100) { dx = canvas.clientWidth * .5; dy = 0 }
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, start: slider.valueAsNumber, dx, dy }
    sweep(false)
  }, true)
  canvas.addEventListener('pointermove', event => {
    if (!box || drag?.id !== event.pointerId) return
    const { x, y, dx, dy, start } = drag
    slider.value = start + 1000 * ((event.clientX-x)*dx + (event.clientY-y)*dy) / (dx*dx + dy*dy)
    render()
  })
  canvas.addEventListener('lostpointercapture', () => { drag = null })
  let remainder = 0
  return {
    close, collapse,
    get enabled() { return Boolean(box) },
    reframe() {
      if (!box) return
      box = view.bounds()
      render()
    },
    tick(dt) {
      if (!sweeping) return
      remainder += dt * 100
      const jump = Math.floor(remainder)
      if (!jump) return
      remainder -= jump
      const next = slider.valueAsNumber + sign * jump
      if (next >= 1000 || next <= 0) sign *= -1
      slider.value = Math.max(0, Math.min(1000, next))
      render()
    },
  }
}
