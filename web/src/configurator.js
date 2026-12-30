import { paints } from './paint.js'
import { configUrl, differences, original, readConfig } from './configuration.js'

const $ = id => document.getElementById(id)
const pressed = (node, value) => node.setAttribute('aria-pressed', String(value))

export function configurator({ apply, focus, prepare, onOpen, layout }) {
  const panel = $('configPanel'), trigger = $('configure'), status = $('configStatus')
  const custom = $('customPaint'), comparison = $('compare'), reset = $('configReset')
  const link = $('configLink'), badge = trigger.querySelector('small')
  const choices = ['flares', 'springs'].map(key => [key, $(key).querySelectorAll('button')])
  const flareNotes = { on: '4 de fibra de vidrio', off: '6 orificios por arco', plain: 'Sin perforaciones' }
  const switches = { satin: $('satinPaint'), dust: $('wheelDust'), bullbar: $('bullbar'), rack: $('roofRack') }
  let options = readConfig(location.href)
  let preview = false, loading = false, attached = false, ready = false, error = false
  let axes = false, notice
  const swatches = paints.map(({name, hex}) => {
    const button = document.createElement('button')
    button.value = hex
    button.title = name
    button.setAttribute('aria-label', name)
    button.style.setProperty('--paint', hex)
    $('paints').insertBefore(button, custom.parentNode)
    button.onclick = () => change({ paint: hex })
    return button
  })
  const effective = () => preview ? original : options
  function sync() {
    const state = effective()
    const count = differences(options).length
    badge.hidden = !count
    badge.textContent = count
    trigger.title = count ? 'Configurar · ' + count + (count === 1 ? ' cambio' : ' cambios') : 'Configurar el vehículo'
    const paint = paints.find(entry => entry.hex === state.paint)
    $('paintName').textContent = paint?.name ?? state.paint.toUpperCase()
    for (const button of swatches) pressed(button, button.value === state.paint)
    if (custom.value !== state.paint) custom.value = state.paint
    custom.parentNode.classList.toggle('custom', !paint)
    custom.parentNode.style.setProperty('--paint', state.paint)
    for (const [key, button] of Object.entries(switches)) button.setAttribute('aria-checked', String(state[key]))
    for (const [key, buttons] of choices) {
      for (const button of buttons) pressed(button, button.value === state[key])
    }
    $('flareNote').textContent = flareNotes[state.flares]
    const coils = state.springs === 'r75'
    $('springNote').textContent = coils ? 'Prototipo con cuatro espirales, brazos y barras Panhard.' :
      'Suspensión estándar con cuatro paquetes de ballestas.'
    const axleBtn = $('focusAxles')
    pressed(axleBtn, axes)
    axleBtn.querySelector('span').textContent = axes ? 'Ver carro' : 'Ver ejes'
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
    if (axes && !delta.springs) focus(false)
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
  $('configClose').onclick = () => { open(false); trigger.focus() }
  custom.oninput = () => change({ paint: custom.value })
  for (const [key, button] of Object.entries(switches)) button.onclick = () => change({ [key]: !effective()[key] })
  for (const [key, buttons] of choices) {
    for (const button of buttons) button.onclick = () => change({ [key]: button.value })
  }
  $('focusAxles').onclick = () => {
    axes = !axes
    focus(axes)
    sync()
  }
  comparison.onclick = () => { preview = !preview; render() }
  reset.onclick = () => change(original)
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
      axes = preview = false
      open(false)
      if (active) render()
    },
    setAxles(onlyAxles) {
      if (axes === onlyAxles) return
      axes = onlyAxles
      sync()
    },
  }
}
