import messages from './messages.json' with { type: 'json' }
import help from './help.json' with { type: 'json' }

// El texto de origen y los nombres del modelo se conservan en español.
// Las traducciones solo afectan a la presentación, nunca a los valores del configurador.
const lookup = (key, lang) => Object.hasOwn(messages, key) ? messages[key][lang === 'en' ? 0 : 1] : key

export function translate(text, lang) {
  if (lang === 'es') return text
  if (Object.hasOwn(messages, text)) return lookup(text, lang)
  const en = lang === 'en'
  const action = text.match(/^(Aislar grupo|Aislar|Ocultar|Mostrar) (.+)$/)
  if (action) {
    const verb = lookup(action[1], lang), name = lookup(action[2], lang)
    return en ? verb + ' ' + name : name + 'を' + verb
  }
  const splines = text.match(/^(Acoplar|Separar) (\d+) estrías$/)
  if (splines) {
    const engage = splines[1] === 'Acoplar'
    return en ? (engage ? 'Engage ' : 'Separate ') + splines[2] + ' splines' :
      splines[2] + '歯のスプラインを' + (engage ? '接続' : '分離')
  }
  if (text.endsWith(' objetos en Blender')) {
    const count = text.split(' ')[0].replaceAll('.', ',')
    return en ? count + ' Blender objects' : 'Blenderオブジェクト ' + count + '個'
  }
  if (text.startsWith('Fusible ')) return lookup('Fusible', lang) + text.slice(7)
  if (text.startsWith('Samurai 1986–87 · PDF pág.')) return lookup('Samurai 1986–87 · PDF pág.', lang) + ' ' + text.split(' ').at(-1)
  if (text.includes(' · ')) return text.split(' · ').map(part => translate(part, lang)).join(' · ')
  // Lecturas variables de los mecanismos (ángulo, recorrido y posición).
  return text.replace(/^(.+?)\s+(?=[(\d−-])/, (prefix, key) =>
    Object.hasOwn(messages, key) ? lookup(key, lang) + ' ' : prefix)
}

export function setupLanguage(onChange) {
  const picker = document.querySelector('#language')
  const code = document.querySelector('.language span')
  const description = document.querySelector('meta[name=description]')
  const title = document.title, summary = description.content
  const paragraphs = Array.from(document.querySelectorAll('#info p'), node =>
    ({ node, original: [...node.childNodes] }))
  const attributes = ['title', 'aria-label', 'placeholder', 'aria-valuetext']
  const sources = new WeakMap()
  let lang = 'es'

  // Los paneles y avisos se crean también después de cargar una malla.
  // Recordar la fuente permite cambiar de idioma sin recargar la escena.
  function localize(node, attr) {
    const value = attr ? node.getAttribute(attr) : node.data
    if (!value || (!/[a-záéíóúñ]/i.test(value) && !sources.has(node))) return
    const fields = sources.get(node) || {}
    const previous = fields[attr]
    const source = previous?.rendered === value ? previous.source : value
    const key = source.trim()
    const parent = node.parentElement?.id
    const contextual = parent === 'brakeState' && key === 'Contacto' ? 'Contacto de freno' :
      parent === 'driveState' && key === 'Embrague abierto' ? 'Embrague desacoplado' : key
    const rendered = lang === 'es' ? source : source.replace(key, () => translate(contextual, lang))
    if (rendered !== source || previous) {
      fields[attr] = { source, rendered }
      sources.set(node, fields)
    }
    if (rendered === value) return
    if (attr) node.setAttribute(attr, rendered)
    else node.data = rendered
  }

  function visit(node) {
    if (node.nodeType === Node.TEXT_NODE) return localize(node)
    if (node.nodeType !== Node.ELEMENT_NODE || node === code || node.matches('svg, script, style, #info p, #selection strong')) return
    for (const attr of attributes) if (node.hasAttribute(attr)) localize(node, attr)
    for (const child of node.childNodes) visit(child)
  }
  const updates = new MutationObserver(records => {
    for (const record of records) {
      if (record.target.matches('#selection strong')) continue
      if (record.type === 'attributes') localize(record.target, record.attributeName)
      else for (const node of record.addedNodes) visit(node)
    }
  })
  function render(next) {
    updates.disconnect()
    lang = next
    document.documentElement.lang = lang
    picker.value = lang
    code.textContent = lang === 'ja' ? '日本語' : lang.toUpperCase()
    document.title = translate(title, lang)
    description.content = translate(summary, lang)
    for (const root of document.querySelectorAll('header, main, dialog')) {
      visit(root)
      if (lang !== 'es' && root.id !== 'info') {
        updates.observe(root, { subtree: true, childList: true, attributeFilter: attributes })
      }
    }
    for (const { node, original } of paragraphs) {
      const translation = help[node.dataset.help]?.[lang]
      if (translation) node.textContent = translation
      else node.replaceChildren(...original)
    }
  }

  const url = new URL(location.href)
  let preferred = url.searchParams.get('lang')
  try { preferred ??= localStorage.getItem('sj410.lang') } catch { /* HTML portátil */ }
  render(['en', 'ja'].includes(preferred) ? preferred : 'es')
  picker.onchange = () => {
    render(picker.value)
    try { localStorage.setItem('sj410.lang', lang) } catch { /* almacenamiento bloqueado */ }
    if (location.protocol !== 'file:') {
      const current = new URL(location.href)
      current.searchParams.set('lang', lang)
      history.replaceState(history.state, '', current)
    }
    onChange()
  }
}
