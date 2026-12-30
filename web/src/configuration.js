import { paints } from './paint.js'

export const original = Object.freeze({
  paint: paints[0].hex, satin: false, dust: true, bullbar: true, rack: true, flares: 'on', springs: 'stock',
})

export function readConfig(url) {
  const params = new URL(url).searchParams
  const paint = params.get('color')
  const flares = params.get('aletines')
  return {
    paint: /^[0-9a-f]{6}$/i.test(paint) ? '#' + paint.toLowerCase() : original.paint,
    satin: params.get('satinado') === '1',
    dust: params.get('polvo') !== '0',
    bullbar: params.get('mataburros') !== '0',
    rack: params.get('parrilla') !== '0',
    flares: flares === '0' ? 'off' : flares === 'original' ? 'plain' : original.flares,
    springs: params.get('suspension') === 'r75' ? 'r75' : 'stock',
  }
}

export function configUrl(url, options) {
  const link = new URL(url)
  const attrs = {
    color: options.paint === original.paint ? null : options.paint.slice(1),
    satinado: options.satin ? '1' : null,
    polvo: options.dust === false ? '0' : null,
    mataburros: options.bullbar ? null : '0',
    parrilla: options.rack ? null : '0',
    aletines: options.flares === 'off' ? '0' : options.flares === 'plain' ? 'original' : null,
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
