import { paints } from './paint.js'

export const spotGroups = [
  { key: 'pods', channel: 'pods', name: 'defensa', support: 'bullbar' },
  { key: 'pillar', channel: 'pillar', name: 'parabrisas' },
  { key: 'roofLights', channel: 'roof', name: 'techo', support: 'rack' },
]

// Guardamos la preferencia aunque se desmonte temporalmente el soporte.
export function mountedSpots(options) {
  return Object.fromEntries(spotGroups.map(({ key, channel, support }) =>
    [channel, options[key] && (!support || options[support])]))
}

// Intensidad visual del polarizado, de 0 (claro) a 100 (máximo).
export const glazingPresets = {
  clear: { windshield: 0, sideGlass: 0, rearGlass: 0 },
  stock: { windshield: 48, sideGlass: 64, rearGlass: 77 },
  medium: { windshield: 25, sideGlass: 50, rearGlass: 60 },
  dark: { windshield: 60, sideGlass: 85, rearGlass: 95 },
}

export const original = Object.freeze({
  paint: paints[0].hex, satin: false, dust: true, bullbar: true, rack: true, flares: 'on', springs: 'stock',
  ...glazingPresets.stock, tint: '',
  pods: true, pillar: true, roofLights: true,
  rims: '', roof: '', seats: '', piping: '', flareColor: '', bumper: '', finish: 'color',
})

export function readConfig(url) {
  const params = new URL(url).searchParams
  function color(name) {
    const value = params.get(name)
    return /^[0-9a-f]{6}$/i.test(value) ? '#' + value.toLowerCase() : ''
  }
  function shade(name, fallback) {
    const value = params.get(name)
    return /^(?:[0-9]{1,2}|100)$/.test(value) ? Number(value) : fallback
  }
  const finish = params.get('acabado')
  const flares = params.get('aletines')
  const spots = params.get('exploradoras')?.split(',')
  const valid = spots?.every(name => spotGroups.some(group => group.name === name))
  return {
    ...Object.fromEntries(spotGroups.map(({ key, name }) =>
      [key, valid ? spots.includes(name) : params.get('exploradoras') !== '0'])),
    paint: color('color') || original.paint,
    windshield: shade('parabrisas', original.windshield),
    sideGlass: shade('puertas', original.sideGlass),
    rearGlass: shade('traseros', original.rearGlass),
    tint: color('tinte'),
    rims: color('rines'),
    seats: color('asientos'),
    piping: color('ribetes'),
    roof: color('techo'),
    flareColor: color('colorAletines'),
    bumper: color('defensas'),
    finish: ['cromo', 'inox', 'rugoso'].includes(finish) ? finish : original.finish,
    satin: params.get('satinado') === '1',
    dust: params.get('polvo') !== '0',
    bullbar: params.get('mataburros') !== '0',
    rack: params.get('parrilla') !== '0',
    flares: flares === '0' ? 'off' : flares === 'original' ? 'plain' : original.flares,
    springs: ['latest', 'd86', 'd84', 'd79', 'r75'].includes(params.get('suspension')) ? 'd86' : 'stock',
  }
}

export function configUrl(url, options) {
  const link = new URL(url)
  const spots = spotGroups.filter(({ key }) => options[key]).map(group => group.name)
  const attrs = {
    exploradoras: spots.length === spotGroups.length ? null : spots.join(',') || '0',
    color: options.paint === original.paint ? null : options.paint.slice(1),
    parabrisas: options.windshield === original.windshield ? null : String(options.windshield),
    puertas: options.sideGlass === original.sideGlass ? null : String(options.sideGlass),
    traseros: options.rearGlass === original.rearGlass ? null : String(options.rearGlass),
    tinte: options.tint.slice(1),
    rines: options.rims.slice(1),
    asientos: options.seats.slice(1),
    ribetes: options.piping.slice(1),
    techo: options.roof.slice(1),
    colorAletines: options.flareColor.slice(1),
    defensas: options.bumper.slice(1),
    acabado: options.finish === original.finish ? null : options.finish,
    satinado: options.satin ? '1' : null,
    polvo: options.dust === false ? '0' : null,
    mataburros: options.bullbar ? null : '0',
    parrilla: options.rack ? null : '0',
    aletines: options.flares === 'off' ? '0' : options.flares === 'plain' ? 'original' : null,
    suspension: options.springs === 'd86' ? 'd86' : null,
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
