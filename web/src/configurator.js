import { paints, metals, paintTargets, piping } from './paint.js'
import { glazingPresets, configUrl, differences, original, readConfig, spotGroups, mountedSpots } from './configuration.js'

const $ = id => document.getElementById(id)
const pressed = (node, value) => node.setAttribute('aria-pressed', String(value))

const tints = [
  { name: 'Humo', hex: '#33383e' }, { name: 'Grafito', hex: '#111318' },
  { name: 'Bronce', hex: '#ac7144' }, { name: 'Verde botella', hex: '#328164' },
  { name: 'Azul acero', hex: '#487eb3' }, { name: 'Violeta', hex: '#84569a' },
]

function swatchPicker(container, custom, select) {
  const buttons = paints.map(() => {
    const button = document.createElement('button')
    container.insertBefore(button, custom.parentNode)
    button.onclick = () => select(button.value)
    return button
  })
  custom.oninput = () => select(custom.value)
  return (colors, base, hex, metal) => {
    const sample = colors.find(entry => entry.hex === hex)
    buttons.forEach((button, i) => {
      const color = colors[i]
      button.value = color.hex
      button.title = color.name
      button.setAttribute('aria-label', color.name)
      button.style.setProperty('--paint', color.hex)
      pressed(button, !metal && color.hex === hex)
    })
    if (custom.value !== (hex || base)) custom.value = hex || base
    custom.parentNode.classList.toggle('custom', !!hex && !sample && !metal)
    custom.parentNode.style.setProperty('--paint', hex || base)
    return metal?.name || sample?.name || hex.toUpperCase() || 'Original'
  }
}

export function configurator({ apply, focus, axleView, prepare, onOpen, layout }) {
  const panel = $('configPanel'), trigger = $('configure'), status = $('configStatus')
  const custom = $('customPaint'), comparison = $('compare'), reset = $('configReset')
  const link = $('configLink'), badge = trigger.querySelector('small')
  const quickStatus = $('quickSuspension').querySelector('p')
  const choices = [
    ['flares', $('flares').querySelectorAll('button')],
    ['springs', document.querySelectorAll('#springs button, #quickSuspension button')],
  ]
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
  const paintPicker = swatchPicker($('paints'), custom, color)
  const tintPicker = swatchPicker($('tints'), $('customTint'), tint => change({ tint }))
  const shades = $('shadePresets').querySelectorAll('button')
  const levels = $('shadeLevels').querySelectorAll('input')
  for (const button of shades) button.onclick = () => change(glazingPresets[button.value])
  for (const slider of levels) slider.oninput = () => change({ [slider.id]: slider.valueAsNumber })
  $('restoreTint').onclick = () => change({ tint: original.tint })
  $('restoreGlass').onclick = () => change({ ...glazingPresets.stock, tint: original.tint })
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
    $('paintName').textContent = paintPicker(colors, base, hex, metal)
  }
  function glazing(state) {
    for (const slider of levels) {
      const level = state[slider.id]
      if (slider.valueAsNumber !== level) slider.valueAsNumber = level
      slider.setAttribute('aria-valuetext', level + '%')
      slider.nextElementSibling.textContent = level + '%'
    }
    for (const button of shades) {
      const preset = glazingPresets[button.value]
      pressed(button, Object.keys(preset).every(key => state[key] === preset[key]))
    }
    $('tintName').textContent = tintPicker(tints, '#171721', state.tint)
    $('restoreTint').disabled = !state.tint
    $('restoreGlass').disabled = !state.tint && Object.keys(glazingPresets.stock).every(key => state[key] === original[key])
  }
  function sync() {
    const state = effective()
    const count = differences(options).length
    badge.hidden = !count
    badge.textContent = count
    trigger.title = count ? 'Configurar · ' + count + (count === 1 ? ' cambio' : ' cambios') : 'Configurar el vehículo'
    palette(state)
    glazing(state)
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
    $('axleViews').hidden = focused !== 'axles'
    const coils = state.springs === 'd84'
    $('springNote').textContent = coils ? 'D84 con cuatro espirales, torres unificadas y un nuevo apoyo para la barra Panhard delantera. Conserva la altura de reposo.' :
      'Suspensión estándar con cuatro paquetes de ballestas.'
    for (const [id, system, text] of [['focusAxles', 'axles', 'Ver ejes'], ['focusCabin', 'cabin', 'Ver interior']]) {
      pressed($(id), focused === system)
      $(id).querySelector('span').textContent = focused === system ? 'Ver carro' : text
    }
    pressed(comparison, preview)
    comparison.querySelector('span').textContent = preview ? 'Ver mis cambios' : 'Ver original'
    reset.disabled = comparison.disabled = !count
    $('shareConfig').hidden = location.protocol === 'file:'
    $('shareConfig').disabled = loading && options.springs === 'd84'
    status.textContent = error ? 'No se cargaron los espirales. Pulsa Modificada para reintentar.' :
      loading && coils ? 'Cargando la suspensión D84…' :
      preview ? 'Ves el original. Tus cambios siguen guardados.' : ''
    quickStatus.hidden = !(loading && coils)
    quickStatus.textContent = quickStatus.hidden ? '' : status.textContent
    link.hidden = true
    clearTimeout(notice)
  }

  // La primera descarga no bloquea la pintura ni la cámara. Si se cambia
  // de opción o de modo mientras llega, solo se aplica el último estado.
  function render() {
    if (!attached) return
    const state = effective()
    if (state.springs === 'd84' && !ready && !loading) {
      loading = true
      prepare().then(() => {
        ready = true
        loading = false
        render()
      }).catch(reason => {
        console.error(reason)
        loading = false
        if (options.springs !== 'd84') return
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
    const next = page.getAttribute('aria-controls')
    if ((focused === 'axles' && next !== 'equipmentPanel') || (focused === 'cabin' && next !== 'colorsPanel')) focus(null)
    for (const item of pages) {
      pressed(item, item === page)
      $(item.getAttribute('aria-controls')).hidden = item !== page
    }
    panel.scrollTop = 0
    layout()
  }
  $('configClose').onclick = () => { open(false); trigger.focus() }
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
  $('focusAxles').onclick = () => {
    focus(focused === 'axles' ? null : 'axles')
    layout()
  }
  for (const button of $('axleViews').querySelectorAll('button')) button.onclick = () => axleView(button.value)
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
    const share = new URL(configUrl(location.href, options))
    if (document.documentElement.lang !== 'es') share.searchParams.set('lang', document.documentElement.lang)
    const url = share.href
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
