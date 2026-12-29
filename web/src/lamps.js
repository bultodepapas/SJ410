// Ensayo visual del frente. El modo de referencia reproduce los aros de la foto 00.
export const channels = {
  halo:'Aros', low:'Bajas', high:'Altas', pods:'Defensa',
  pillar:'Parabrisas', roof:'Techo', turn:'Intermitentes delanteros',
}

export function toggleLamp(enabled, id) {
  if (enabled.has(id)) enabled.delete(id)
  else {
    if (id === 'low') enabled.delete('high')
    if (id === 'high') enabled.delete('low')
    enabled.add(id)
  }
}

export function applyLamp(mat, on) {
  const group = mat.userData.lamp
  const surface = mat.transparent
  if (surface && (group === 'low' || group === 'high')) {
    mat.color.setHex(0x40546a)
    mat.roughness = .23
    mat.metalness = .08
  }
  mat.emissive.setHex(group==='turn' ? 0xff6906 : group==='roof' ? 0xffecd1 : 0xe5f4ff)
  mat.emissiveIntensity = !on ? 0 : group==='turn' ? 2.8 : group==='halo' ? 5.5 : surface ? 8.5 : 13
  if (surface) {
    mat.userData.restOpacity ??= ['low','high'].includes(group) ? .72 : mat.opacity
    mat.opacity = on ? (group==='pods' || group==='pillar' ? .64 : .9) : mat.userData.restOpacity
    mat.depthWrite = false
  }
}

export function lampControls(scene, invalidate, clear, reduced) {
  const enabled = new Set(['halo'])
  const materials = new Set()
  scene.traverse(o => {
    if (o.material?.userData.lamp) materials.add(o.material)
  })
  const buttons = new Map()
  const container = document.querySelector('#lamp-controls')
  const panel = document.querySelector('#lamp-panel')
  const trigger = document.querySelector('#lamps')
  function open(show) {
    panel.hidden = !show
    trigger.setAttribute('aria-expanded',String(show))
  }
  function draw(flash = true) {
    for (const m of materials) {
      const id = m.userData.lamp
      applyLamp(m, enabled.has(id) && (id !== 'turn' || flash))
    }
    invalidate()
  }
  function update() {
    clear()
    for (const [id,button] of buttons) button.setAttribute('aria-pressed', String(enabled.has(id)))
    trigger.querySelector('small').textContent = String(enabled.size)
    draw()
  }
  for (const [id,label] of Object.entries(channels)) {
    const button = document.createElement('button')
    button.dataset.lamp = id
    button.textContent = label
    button.onclick = () => { toggleLamp(enabled,id); update() }
    container.append(button)
    buttons.set(id,button)
  }
  trigger.onclick = () => open(panel.hidden)
  document.querySelector('#lamp-close').onclick = () => { open(false); trigger.focus() }
  document.querySelector('#lamp-off').onclick = () => { enabled.clear(); update() }
  update()
  let prev = true
  return {
    close: () => open(false),
    equipment({ bullbar, rack }) {
      buttons.get('pods').disabled = !bullbar
      buttons.get('roof').disabled = !rack
      document.querySelector('[data-closeup="pod"]').disabled = !bullbar
      if (!bullbar) enabled.delete('pods')
      if (!rack) enabled.delete('roof')
      update()
    },
    tick(now) {
      if (!enabled.has('turn')) return
      const flash = reduced.matches || now%850 < 425
      if (flash !== prev) { draw(flash); prev = flash }
    },
  }
}
