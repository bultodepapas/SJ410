// Desplazamientos acumulativos [inicio, fin, X, Y, Z]. El eje Y de glTF es vertical.
// Cada etapa arranca y termina en reposo. Las ruedas salen por el eje de sus bujes.
export const stroke = 84
const wheel = (end, side, y) => [
  [0, 13, 0, 0, side * 2.2],
  [16, 56, end, 0, 0],
  [42, 80, 0, y, 0],
]
const door = (side, y) => [
  [0, 14, 0, 0, side * 2.32],
  [18, 50, 0, y, 0],
  [44, 74, side * 1.17, 0, 0],
]
const lift = [6, 19, 0, 1.12, 0]
// Apartar el cortafuegos y el tablero del motor al levantar la cabina.
const release = [7, 10, .025, 0, 0]
const align = [11, 14, -.025, 0, 0]
const lower = [6, 16, 0, -1.01, 0]
const seats = [
  [14, 16, .05, .045, 0], [16, 22, 0, 1.335, 0], [18, 20, -.05, 0, 0],
]
const routes = {
  frame: [],
  fl: wheel(-3.18, 1, -.06), fr: wheel(-2.34, -1, -1.48),
  rl: wheel(2.34, 1, -1.15), rr: wheel(4.16, -1, -3.89),
  front: [[0, 24, -2.7, 0, 0], [26, 45, 0, 1.12, 0], [48, 78, -.68, 0, 0]],
  tail: [[0, 18, 1.96, 0, 0], [20, 42, 0, 1.91, 0], [55, 78, 0, 0, -.84]],
  left: door(1, 2.16), right: door(-1, .54),
  hood: [[0, 22, 0, 3.26, 0], [24, 50, -1.98, 0, 0]],
  rack: [[0, 24, 0, 3.91, 0], [35, 67, -.46, 0, 0], [59, 84, 0, -.81, 0]],
  roof: [[2, 26, 0, 3.12, 0], [55, 80, 0, -1.09, 0]],
  body: [lift, release, align],
  // Levantar el interior con la carrocería, extraerlo por el hueco del techo y
  // llevarlo al lado libre antes de acercar el techo para la vista final.
  cabin: [lift, release, align, ...seats, [28, 47, 0, 0, 1.65],
    [45, 68, 3.23, 0, 0], [64, 84, 0, -2.14, 0]],
  // Desacoplar el motor de sus apoyos, salvar el travesaño y luego avanzar.
  engine: [[13, 17, 0, .19, 0], [17, 28, -1.72, 0, 0], [25, 28, 0, -.19, 0]],
  body_screen: [
    [5, 10, 0, .16, 0], [5, 8, 0, 0, .004], [8, 10, 0, 0, -.004], [10, 14, -.51, 0, 0],
    [22, 26, .51, 0, 0], [26, 28, 0, -.16, 0],
  ],
  steer: [[14, 26, 0, 0, 1.6], [19, 33, -1.74, 0, 0], [48, 69, 0, -.32, 0]],
  axles: [[1, 17, 0, -2.19, 0]],
  drive: [lower],
  fuel: [lower, [16, 23, 0, -.66, -.21], [21, 28, 0, 0, -1.43], [30, 61, 2.69, 0, 0], [52, 84, 0, .3, 0]],
  brakes: [lower, [16, 23, .45, .92, -.26], [23, 28, 0, 0, 1.88], [32, 57, 0, -.95, 0], [58, 84, 1.14, 0, 0]],
}

function positionAt(stages, frame) {
  const pos = [0, 0, 0]
  for (const [start, end, x, y, z] of stages) {
    const u = Math.max(0, Math.min(1, (frame - start) / (end - start)))
    const distance = u * u * (3 - 2 * u)
    pos[0] += distance * x
    pos[1] += distance * y
    pos[2] += distance * z
  }
  return pos
}

// Una sola tabla para el visor y el archivo de Blender. La interpolación lineal
// entre muestras conserva la misma posición incluso al arrastrar el control.
const tracks = Object.fromEntries(Object.entries(routes).map(([id, stages]) =>
  [id, Array.from({length: stroke + 1}, (_, i) => positionAt(stages, i))]))

// Apartar las alfombrillas y sacar el banco trasero por el hueco que dejan
// los asientos delanteros. Las posiciones de los hijos son relativas al padre.
const extras = {
  cabin_rear: [
    [18, 21, -.76, 0, 0], [21, 23, 0, .45, 0],
    [23, 25, .76, 0, 0], [25, 28, 0, .93, 0],
  ],
  cabin_mats: [
    [14, 16, 0, .045, 0], [15, 16, .10, 0, 0], [16, 22, 0, 1.335, 0],
    [18, 20, -.10, 0, 0],
  ],
}
for (const [id, stages] of Object.entries(extras)) {
  tracks[id] = Array.from({length: stroke + 1}, (_, i) => {
    if (i >= 28) return [0, 0, 0]
    const reference = positionAt(seats, i)
    return positionAt(stages, i).map((x, j) => x - reference[j])
  })
}

export function offsetAt(id, t) {
  const frame = Math.max(0, Math.min(1, t)) * stroke
  const i = Math.min(stroke - 1, Math.floor(frame))
  const a = tracks[id][i], b = tracks[id][i + 1]
  return a.map((value, axis) => value + (b[axis] - value) * (frame - i))
}

// Acomodar el escape hacia delante mientras baja el conjunto de servicio.
for (let i = 17; i < 22; i++) {
  const k = 1 - Math.abs(i - 19) / 3
  tracks.fuel[i][0] -= .195 * k
  tracks.fuel[i][2] += .052 * k
}

// Los tramos aligerados de las conducciones se desvían localmente al retirarse.
// Controles en milímetros respecto al sistema indicado. Vuelven a su soporte
// visual tras liberar la interferencia, también al reproducir en sentido inverso.
const lines = {
  brakes_service: [
    ['engine', [5, 0, 0, 0], [6, 21, -9, 21], [7, 9, -24, 27], [8, 9, -63, 18], [11]],
    ['drive', [16], [18, 0, 0, 0], [19, 24, 120, 72], [22, 192, 132, 78], [23, 216, 144, 78], [24, 246, 156, 60], [25, 450, 920, -260], [28]],
  ],
  brakes_parking: [['fuel', [16], [19, -70, 280, 320], [23]]],
  brakes_rearpipe: [['fuel', [16], [19, 0, 0, 440], [23]]],
}

for (const [id, legs] of Object.entries(lines)) {
  const deltas = tracks[id] = Array.from({length: stroke + 1}, () => [0, 0, 0])
  for (const [reference, ...keys] of legs) {
    const path = keys.map(([i, ...offset]) => [i, ...tracks[reference][i].map(
      (value, j) => offset.length ? value + offset[j] / 1000 : tracks.brakes[i][j])])
    for (let k = 1; k < path.length; k++) {
      const [start, ...a] = path[k - 1], [end, ...b] = path[k]
      for (let i = start; i < end; i++) {
        deltas[i] = a.map((v, j) => v + (b[j] - v) * (i - start) / (end - start) - tracks.brakes[i][j])
      }
    }
  }
}

export function relativeOffsetAt(id, t) {
  return offsetAt(id, t)
}
