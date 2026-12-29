// Nombres del despiece de Blender. El parachoques, sus direccionales y el
// portaplaca comparten materiales con la defensa, pero se quedan en el carro.
const members = new Set([
  'Front bar stay', 'Lamp rail', 'R16 / Cross tube', 'R16 / Bumper cheek hex',
  'R16 / Bumper cheek stud', 'R18 / Guard bolt',
  'Auxiliary stay', 'R15 / Square lamp pedestal', 'R16 / Auxiliary gusset',
  'R16 / Auxiliary lamp bed', 'R18 / Auxiliary clamp',
  'R17 / Cast worklight rim', 'R17 / Worklamp glass', 'R17 / Flood seal',
  'R17 / LED backplate', 'R17 / Worklight hex', 'R17 / Worklight screw',
  'R44 / Zócalo desmontable', 'R44 / Pie del zócalo',
])

// Las dos exploradoras de flood() en model/optics/lamps.py. Las conexiones
// H4 y guías de los faros redondos también llevan el prefijo R44.
const flood = /^R44 \/ (Fundición|Mejilla|Tornillo|Aleta|Talón|Copa|LED|Prensaestopa|Latiguillo|Conector auxiliar|Empaque auxiliar|Pestaña auxiliar) /

export function bullbarPieces(index) {
  const pieces = new Set()
  if (!index) return pieces
  for (const piece of index.objects.values()) {
    if (piece.group.userData.id !== 'front') continue
    const name = piece.label.replace(/\.\d+$/, '')
    if (members.has(name) || /^R(25|30) \/ Guard \/ /.test(name) || flood.test(name)) pieces.add(piece)
  }
  return pieces
}
