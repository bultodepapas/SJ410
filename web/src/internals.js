// Agrupar por función sin mover nodos fuera de sus ejes animados de Blender.
const coolingLabels = new Map([
  ['Fan blade','Aspa'],['Fan extension','Prolongación del eje'],['Fan hub','Cubo del ventilador'],
  ['Washer','Arandela'],['Hex fastener','Tornillo hexagonal'],['Radiator support','Apoyo del radiador'],
  ['Reservoir base','Base del depósito'],['Reservoir bracket','Soporte del depósito'],
  ['Retaining band','Banda de sujeción'],['Reservoir cap','Tapa del depósito'],
  ['Recovery reservoir','Depósito de reserva'],['Bottle neck','Cuello del depósito'],
])

export function internalSystems(scene) {
  const byId = new Map()
  scene.traverse(mesh => {
    if (!mesh.isMesh) return
    let part = mesh
    while (part && !part.userData.system) part = part.parent
    if (!part) throw new Error('Pieza sin sistema ' + mesh.name)
    const { system: id, label } = part.userData
    if (!byId.has(id)) {
      const meshes = []
      byId.set(id, {
        userData: { id, label }, meshes,
        get visible() { return meshes.some(m => m.visible) },
        set visible(value) { meshes.forEach(m => { m.visible = value }) },
      })
    }
    const name = part.userData.part
    const labelEs = ['recovery','mounts','fan'].includes(id) && coolingLabels.get(name.split('.')[0])
    mesh.userData.part = labelEs || name
    mesh.userData.system = id
    if(part.userData.side)mesh.userData.side=part.userData.side
    byId.get(id).meshes.push(mesh)
  })
  const order = ['pistons', 'valves', 'timing', 'fly53', 'accessory53', 'charging53', 'distributor53', 'spark53', 'manual57','range57','clutch56','release56','gear56','select56','transfer56','prop56','front56','rear56','half56','wheels61',
    'board66','foot66','pull66','stop66','cable66','carb66','lamp66','wheel66','front68','rear68','pipes68',
    'hubBody','hubAxle','hubRing','hubCam','hubSpring',
    'clutch', 'release', 'gears', 'transfer', 'diff',
    'flywheel', 'ring', 'pinion', 'stud', 'seat', 'nut', 'wiperL', 'wiperR', 'linkage', 'glass', 'holder', 'base', 'can',
    'barrel', 'segments', 'scraper', 'conrod',
    'spark', 'barrels', 'valves47', 'bowl47', 'thermo',
    'cast49', 'top49', 'bottom49', 'seat49', 'stud49', 'link49', 'pipe49',
    'drive52', 'fan52', 'front52', 'rotor52', 'bearing52', 'core52', 'rear52', 'shell52', 'bolts52',
    'case', 'clips', 'lid', 'element', 'hose', 'core', 'tanks', 'mounts', 'shroud', 'fan', 'hoses', 'recovery',
    'sheet', 'flare', 'cups', 'washers', 'bolts', 'socket', 'lens', 'screws']
  return order.filter(id => byId.has(id)).map(id => byId.get(id))
}
