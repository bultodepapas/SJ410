import { paints, metals, paintTargets, piping } from './paint.js'
import { configUrl, differences, original, readConfig, spotGroups, mountedSpots } from './configuration.js'

const $ = id => document.getElementById(id)
const pressed = (node, value) => node.setAttribute('aria-pressed', String(value))

export function configurator({ apply, focus, prepare, onOpen, layout }) {
  const panel = $('configPanel'), trigger = $('configure'), status = $('configStatus')
  const custom = $('customPaint'), comparison = $('compare'), reset = $('configReset')
  const link = $('configLink'), badge = trigger.querySelector('small')
  const choices = ['flares', 'springs'].map(key => [key, $(key).querySelectorAll('button')])
  const flareNotes = { on: '4 de fibra de vidrio', off: '6 orificios por arco', plain: 'Sin perforaciones' }
  const switches = { satin: $('satinPaint'), dust: $('wheelDust'), bullbar: $('bullbar'), rack: $('roofRack') }
  const availableSpots = state => spotGroups.filter(({ support }) => !support || state[support])
  let options = readConfig(location.href)
  let preview = false, loading = false, attached = false, ready = false, error = false
  let focused = null, notice
  let seatZone = 'seats'
  const seatZones = $('seatZones').querySelectorAll('button')
  const colorKey = () => target === 'seats' ? seatZone : target
  let target = 'paint'
  const targets = Object.entries(paintTargets).map(([key, { label }]) => {
    const button = document.createElement('button')
    button.value = key
    button.textContent = label
    button.onclick = () => {
      if (focused === 'cabin' && key !== 'seats') focus(null)
      target = key
      sync()
      layout()
    }
    $('paintTargets').append(button)
    return button
  })
  const finishes = $('bumperFinishes').querySelectorAll('button')
  const swatches = paints.map(() => {
    const button = document.createElement('button')
    $('paints').insertBefore(button, custom.parentNode)
    button.onclick = () => color(button.value)
    return button
  })
  const effective = () => preview ? original : options
  function color(hex) {
    const delta = { [colorKey()]: hex }
    if (target === 'bumper' && options.finish !== 'rugoso') delta.finish = 'color'
    change(delta)
  }
  function palette(state) {
    const bumper = target === 'bumper'
    const metal = bumper && metals[state.finish]
    const key = colorKey()
    const { colors, base, label } = key === 'piping' ? piping : paintTargets[key]
    const hex = state[key]
    $('seatZones').hidden = $('focusCabin').hidden = target !== 'seats'
    for (const button of seatZones) pressed(button, button.value === seatZone)
    for (const button of targets) {
      const key = button.value
      const finish = key === 'bumper' && metals[state.finish]
      button.style.setProperty('--sample', finish?.hex || state[key] || paintTargets[key].base)
      pressed(button, target === key)
    }
    $('paintTitle').textContent = label
    $('bumperFinishes').hidden = !bumper
    for (const button of finishes) pressed(button, button.value === state.finish)
    $('paintTools').hidden = target === 'paint'
    $('mountFlares').hidden = target !== 'flareColor' || state.flares === 'on'
    $('bumperNote').hidden = !bumper || !state.bullbar
    $('restorePaint').disabled = hex === original[key] && (!bumper || state.finish === 'color')
    const paint = colors.find(entry => entry.hex === hex)
    $('paintName').textContent = metal?.name || paint?.name || hex.toUpperCase() || 'Original'
    swatches.forEach((button, i) => {
      const sample = colors[i]
      button.value = sample.hex
      button.title = sample.name
      button.setAttribute('aria-label', sample.name)
      button.style.setProperty('--paint', sample.hex)
      pressed(button, !metal && sample.hex === hex)
    })
    if (custom.value !== (hex || base)) custom.value = hex || base
    custom.parentNode.classList.toggle('custom', !!hex && !paint && !metal)
    custom.parentNode.style.setProperty('--paint', hex || base)
  }
  function sync() {
    const state = effective()
    const count = differences(options).length
    badge.hidden = !count
    badge.textContent = count
    trigger.title = count ? 'Configurar · ' + count + (count === 1 ? ' cambio' : ' cambios') : 'Configurar el vehículo'
    palette(state)
    for (const [key, button] of Object.entries(switches)) button.setAttribute('aria-checked', String(state[key]))
    const mounted = mountedSpots(state)
    for (const { key, channel, support } of spotGroups) {
      const button = $(key)
      button.disabled = !!support && !state[support]
      button.setAttribute('aria-checked', String(mounted[channel]))
      button.title = button.disabled ? 'Monta primero ' + (support === 'rack' ? 'la parrilla' : 'el mataburros') : ''
    }
    $('allSpots').textContent = Object.values(mounted).some(Boolean) ? 'Quitar todas' : 'Montar todas'
    for (const [key, buttons] of choices) {
      for (const button of buttons) pressed(button, button.value === state[key])
    }
    $('flareNote').textContent = flareNotes[state.flares]
    const coils = state.springs === 'r75'
    $('springNote').textContent = coils ? 'Prototipo con cuatro espirales, brazos y barras Panhard.' :
      'Suspensión estándar con cuatro paquetes de ballestas.'
    for (const [id, system, text] of [['focusAxles', 'axles', 'Ver ejes'], ['focusCabin', 'cabin', 'Ver interior']]) {
      pressed($(id), focused === system)
      $(id).querySelector('span').textContent = focused === system ? 'Ver carro' : text
    }
    pressed(comparison, preview)
    comparison.querySelector('span').textContent = preview ? 'Ver mis cambios' : 'Ver original'
    reset.disabled = comparison.disabled = !count
    $('shareConfig').hidden = location.protocol === 'file:'
    $('shareConfig').disabled = loading && options.springs === 'r75'
    status.textContent = error ? 'No se cargaron los espirales. Pulsa Espirales R75 para reintentar.' :
      loading && coils ? 'Cargando la suspensión R75…' :
      preview ? 'Ves el original. Tus cambios siguen guardados.' : ''
    link.hidden = true
    clearTimeout(notice)
  }

  // La primera descarga no bloquea la pintura ni la cámara. Si se cambia
  // de opción o de modo mientras llega, solo se aplica el último estado.
  function render() {
    if (!attached) return
    const state = effective()
    if (state.springs === 'r75' && !ready && !loading) {
      loading = true
      prepare().then(() => {
        ready = true
        loading = false
        render()
      }).catch(reason => {
        console.error(reason)
        loading = false
        if (options.springs !== 'r75') return
        options = { ...options, springs: 'stock' }
        error = true
        save()
        render()
        if (attached && panel.hidden) open(true)
      })
    }
    apply(ready ? state : { ...state, springs: 'stock' })
    sync()
  }

  function save() {
    const url = configUrl(location.href, options)
    if (location.protocol !== 'file:' && location.href !== url) history.replaceState(history.state, '', url)
  }
  function change(delta) {
    if (focused === 'axles' && !delta.springs) focus(null)
    options = { ...options, ...delta }
    preview = error = false
    save()
    render()
  }
  function open(show) {
    if (show === !panel.hidden) return
    if (show) onOpen()
    else if (preview) {
      preview = false
      render()
    }
    panel.hidden = !show
    trigger.setAttribute('aria-expanded', String(show))
    layout()
    if (show) {
      panel.scrollTop = 0
      $('configClose').focus({ preventScroll: true })
    }
  }

  trigger.onclick = () => open(true)
  const pages = $('configPages').querySelectorAll('button')
  for (const page of pages) page.onclick = () => {
    const colors = page.getAttribute('aria-controls') === 'colorsPanel'
    if ((focused === 'axles' && colors) || (focused === 'cabin' && !colors)) focus(null)
    for (const item of pages) {
      pressed(item, item === page)
      $(item.getAttribute('aria-controls')).hidden = item !== page
    }
    panel.scrollTop = 0
    layout()
  }
  $('configClose').onclick = () => { open(false); trigger.focus() }
  custom.oninput = () => color(custom.value)
  $('useBody').onclick = () => color(options.paint)
  $('restorePaint').onclick = () => change(target === 'bumper'
    ? { bumper: original.bumper, finish: original.finish } : { [colorKey()]: original[colorKey()] })
  $('mountFlares').onclick = () => change({ flares: 'on' })
  for (const button of finishes) button.onclick = () => change({ finish: button.value })
  for (const [key, button] of Object.entries(switches)) button.onclick = () => change({ [key]: !effective()[key] })
  for (const [key, buttons] of choices) {
    for (const button of buttons) button.onclick = () => change({ [key]: button.value })
  }
  for (const { key } of spotGroups) $(key).onclick = () => change({ [key]: !effective()[key] })
  $('allSpots').onclick = () => {
    const state = effective()
    const available = availableSpots(state)
    const install = !available.some(({ key }) => state[key])
    change(Object.fromEntries(available.map(({ key }) => [key, install])))
  }
  for (const button of seatZones) button.onclick = () => { seatZone = button.value; sync() }
  $('focusAxles').onclick = () => focus(focused === 'axles' ? null : 'axles')
  $('focusCabin').onclick = () => focus(focused === 'cabin' ? null : 'cabin')
  comparison.onclick = () => { preview = !preview; render() }
  reset.onclick = () => {
    if (focused === 'cabin') focus(null)
    target = 'paint'
    seatZone = 'seats'
    change(original)
    layout()
  }
  $('shareConfig').onclick = async () => {
    const url = configUrl(location.href, options)
    try {
      await navigator.clipboard.writeText(url)
      status.textContent = 'Enlace copiado'
      clearTimeout(notice)
      notice = setTimeout(sync, 2200)
    } catch {
      link.hidden = false
      link.value = url
      link.select()
      status.textContent = 'Copia el enlace seleccionado'
    }
  }
  return {
    get opened() { return !panel.hidden },
    close: () => open(false),
    show(active) {
      trigger.hidden = !active
      attached = active
      focused = null
      preview = false
      open(false)
      if (active) render()
    },
    setFocus(system) {
      if (focused === system) return
      focused = system
      sync()
    },
  }
}
