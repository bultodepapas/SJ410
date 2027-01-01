// Nombres del despiece de Blender. El parachoques, sus direccionales y el
// portaplaca comparten materiales con la defensa, pero se quedan en el carro.
const members = new Set([
  'Front bar stay', 'Lamp rail', 'R16 / Cross tube', 'R16 / Bumper cheek hex',
  'R16 / Bumper cheek stud', 'R18 / Guard bolt',
])
const pods = new Set([
  'Auxiliary stay', 'R15 / Square lamp pedestal', 'R16 / Auxiliary gusset',
  'R16 / Auxiliary lamp bed', 'R18 / Auxiliary clamp',
  'R17 / Cast worklight rim', 'R17 / Worklamp glass', 'R17 / Flood seal',
  'R17 / LED backplate', 'R17 / Worklight hex', 'R17 / Worklight screw',
  'R44 / Zócalo desmontable', 'R44 / Pie del zócalo',
])

// Las dos exploradoras de flood() en model/optics/lamps.py. Las conexiones
// H4 y guías de los faros redondos también llevan el prefijo R44.
const flood = /^R44 \/ (Fundición|Mejilla|Tornillo|Aleta|Talón|Copa|LED|Prensaestopa|Latiguillo|Conector auxiliar|Empaque auxiliar|Pestaña auxiliar) /

function isPod(name) {
  return name.startsWith('E46 · D-') || pods.has(name) || flood.test(name)
}

export function bullbarPieces(index) {
  const pieces = new Set()
  if (!index) return pieces
  for (const piece of index.objects.values()) {
    if (piece.group.userData.id !== 'front') continue
    const name = piece.label.replace(/\.\d+$/, '')
    if (members.has(name) || /^R(25|30) \/ Guard \/ /.test(name) || isPod(name)) pieces.add(piece)
  }
  return pieces
}

// R21 comparte tornillería entre la parrilla y las cuatro ópticas.
// Las series 054–085 son las abrazaderas, los pivotes y las rejillas.
const roofParts = [
  'Lamp rim', 'Lamp bucket', 'Lamp pigtail', 'Lamp •', 'Driving bowl', 'Reflector reveal',
  'H3 socket', 'Silver cap', 'Axial burner', 'Lens', 'Fluted optic', 'Trunnion boss',
  'Harness', 'Guard standoff', 'Curved stone guard', 'Stone guard', 'Rear gland',
  'Wrap clamp', 'Aim pin', 'Pitch clevis', 'Guard • badge', 'Badge • rib', 'Two-pin barrel',
  'Takeoff', 'Branch moulding', 'Feed', 'Loom',
]
function roofLight(label) {
  if (!label.startsWith('R21 / ')) return false
  const part = label.slice(6)
  const bolt = /^(Washer|Hex head|Drive recess)\.(\d+)$/.exec(part)
  return bolt ? +bolt[2] >= 54 && +bolt[2] <= 85 : roofParts.some(prefix => part.startsWith(prefix))
}

export function spotPieces(index) {
  const groups = { pods: new Set(), pillar: new Set(), roof: new Set() }
  if (!index) return groups
  for (const piece of index.objects.values()) {
    const id = piece.group.userData.id
    if (id === 'front' && isPod(piece.label.replace(/\.\d+$/, ''))) groups.pods.add(piece)
    if (id === 'rack' && roofLight(piece.label)) groups.roof.add(piece)
    if (id === 'body' && /^(R31 \/ |E46 · P-|O86 \/ (Pillar amber filter|Filter retaining lip))/.test(piece.label)) groups.pillar.add(piece)
  }
  // En el riel y los reflectores hay caras compartidas sin ID de pieza.
  // Se retiran solo con el conjunto completo, nunca al ocultar una pieza.
  const shared = { batches: new Set() }
  for (const batch of index.batches.values()) {
    if (!batch.spans.some(s => !s.piece) || !batch.spans.some(s => groups.pillar.has(s.piece))) continue
    if (batch.spans.every(s => !s.piece || groups.pillar.has(s.piece))) {
      for (const span of batch.spans) if (!span.piece) span.assembly = shared
      shared.batches.add(batch)
    }
  }
  if (shared.batches.size) groups.pillar.add(shared)
  return groups
}
