const names = {
  'Main bearing': 'Cojinete de bancada', 'Crank counterweight': 'Contrapeso del cigüeñal',
  'Crank nose': 'Extremo del cigüeñal', 'Crank throw': 'Muñequilla de biela',
  'Crank web': 'Brazo del cigüeñal', 'Flywheel register': 'Centrador del volante',
  'Main journal': 'Muñón de bancada', 'Piston crown insert': 'Inserto de la corona del pistón',
  'Piston ring': 'Anillo del pistón', 'Wrist pin': 'Bulón del pistón',
  'Wrist pin boss': 'Alojamiento del bulón', 'Big end': 'Cabeza de biela',
  'Connecting rod': 'Biela', 'Little end': 'Pie de biela', 'Rod flange': 'Reborde de biela',
  Camshaft: 'Árbol de levas', 'Cam journal': 'Muñón del árbol de levas',
  'Valve head': 'Cabeza de válvula', 'Valve stem': 'Vástago de válvula',
  'Valve spring': 'Resorte de válvula', 'Valve spring seat': 'Asiento del resorte',
  'Rocker arm': 'Balancín', 'Rocker bush': 'Buje del balancín', 'Rocker shaft': 'Eje de balancines',
  'Timing belt': 'Correa de distribución', 'Cam sprocket': 'Polea dentada del árbol de levas',
  'Crank sprocket': 'Piñón del cigüeñal', 'Tensioner roller 58': 'Rodillo tensor',
  'Hex fastener': 'Tornillo hexagonal', Washer: 'Arandela',
}

export function engineLabel(name) {
  const base = name.replace(/\.\d+$/, '')
  if (/^Piston [1-4]$/.test(base)) return base.replace('Piston', 'Pistón')
  return names[base] ?? name
}

// El banco de R45 contiene dos vueltas completas del cigüeñal entre F31 y F151.
// La altura de cada barra se obtiene de la misma pista de posición que anima la malla.
export function pistonGauge(group, clip) {
  return [1, 2, 3, 4].map(number => {
    const node = group.meshes.find(m => m.userData.part === 'Piston ' + number).parent
    const track = clip.tracks.find(t => t.name === node.name + '.position')
    const heights = track.values.filter((_, i) => i % 3 === 1)
    const min = Math.min(...heights), travel = Math.max(...heights) - min
    return () => (node.position.y - min) / travel
  })
}

// Los bancos de extracción vuelven por el mismo camino. Solo el motor enlaza
// directamente el final del ciclo con el principio sin invertir la rotación.
export function advance(t, direction, step, repeat, cyclic) {
  const next = t + direction * step
  if (next > 0 && next < 1) return { t: next, direction }
  if (!repeat) return { t: direction > 0 ? 1 : 0, direction, stop: true }
  if (cyclic) return { t: next < 0 ? 1 + next : next - 1, direction }
  return { t: next <= 0 ? -next : 2 - next, direction: -direction }
}
