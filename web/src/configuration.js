import { paints } from './paint.js'

export const original = Object.freeze({ paint: paints[0].hex, bullbar: true, rack: true, springs: 'stock' })

export function readConfig(url) {
  const params = new URL(url).searchParams
  const paint = params.get('color')
  return {
    paint: /^[0-9a-f]{6}$/i.test(paint) ? '#' + paint.toLowerCase() : original.paint,
    bullbar: params.get('mataburros') !== '0',
    rack: params.get('parrilla') !== '0',
    springs: params.get('suspension') === 'r75' ? 'r75' : 'stock',
  }
}

export function configUrl(url, options) {
  const link = new URL(url)
  const attrs = {
    color: options.paint === original.paint ? null : options.paint.slice(1),
    mataburros: options.bullbar ? null : '0',
    parrilla: options.rack ? null : '0',
    suspension: options.springs === 'r75' ? 'r75' : null,
  }
  for (const [key, value] of Object.entries(attrs)) {
    if (value) link.searchParams.set(key, value)
    else link.searchParams.delete(key)
  }
  return link.href
}

export function differences(options) {
  return Object.keys(original).filter(key => options[key] !== original[key])
}
