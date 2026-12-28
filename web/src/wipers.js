// Los nombres de Blender se conservan en el GLB para rastrear cada pieza.
const labels = {
  'ball cup': 'Cazoleta de rótula', 'bearing sleeve': 'Manguito del eje',
  'body flange': 'Brida del cuerpo', 'brass bush': 'Casquillo de latón',
  bridge: 'Puente', 'brush cap': 'Tapa de escobillas del motor',
  circlip: 'Anillo de retención', 'connecting link': 'Biela de accionamiento',
  cover: 'Tapa', cup: 'Cazoleta', 'driver slot': 'Ranura de tornillo',
  eccentric: 'Excéntrica', 'embossed rib': 'Nervio estampado',
  equaliser: 'Barra de sincronización', 'gear case': 'Caja reductora',
  heel: 'Base', hub: 'Cubo', joint: 'Articulación', lever: 'Palanca',
  'motor jacket': 'Carcasa del motor', 'output bearing': 'Cojinete de salida',
  'output shaft': 'Eje de salida', 'pressed flange': 'Brida estampada',
  'pressed spine': 'Refuerzo estampado', seam: 'Unión de carcasa', 'side return': 'Pliegue lateral',
  socket: 'Conector', 'spindle bracket': 'Soporte del pivote', 'stub nut': 'Tuerca de eje',
  stud: 'Perno', 'terminal neck': 'Cuello del terminal', 'tie bolt': 'Tornillo pasante',
  wrist: 'Muñequilla', zinc: 'Tornillo cincado',
  'EPDM glazing seal': 'Sello de vidrio de EPDM', Windshield: 'Parabrisas',
  'bright locking spline': 'Junquillo de cierre', 'cabin welt': 'Ribete interior',
  'ceramic border': 'Borde cerámico', 'flange nut': 'Tuerca con brida',
  'flanged access port': 'Abertura de servicio', 'folded reveal': 'Reborde plegado',
  gasket: 'Junta', 'hollow sill': 'Travesaño inferior', 'inner sealing edge': 'Labio interior',
  'interior return': 'Pliegue interior', 'jet eye': 'Orificio del rociador',
  'lock spline joint': 'Empalme del junquillo', 'outer return': 'Pliegue exterior',
  'pillar closing sheet': 'Chapa de cierre del pilar', 'pressed rib': 'Nervio estampado',
  'seal corner': 'Esquina del sello', shank: 'Vástago', 'sill weatherstrip': 'Burlete inferior',
  'soft rolled lip': 'Labio flexible', throat: 'Garganta', 'twin jet': 'Rociador doble',
  axle: 'Eje', 'bent extension': 'Extensión del brazo', 'bulkhead nut': 'Tuerca del pasamuros',
  cap: 'Capuchón', 'centre cheek': 'Placa central', 'clip eye': 'Ojal de sujeción',
  'contact lip': 'Labio de la escobilla', 'dished washer': 'Arandela cóncava',
  'dust skirt': 'Guardapolvo', 'folded claw': 'Garra plegada', gland: 'Pasamuros',
  'head neck': 'Cuello del brazo', 'lift hinge': 'Bisagra del brazo', locknut: 'Contratuerca',
  'peened pin': 'Pasador remachado', 'pivot button': 'Botón del pivote',
  'pressed channel': 'Canal estampado', 'primary yoke': 'Arco principal',
  'return hook': 'Gancho de retorno', 'rocker pin': 'Pasador del balancín',
  'rocking bridge': 'Puente basculante', 'sealing ring': 'Anillo de sellado',
  'spring rail': 'Lámina elástica', 'spring retainer': 'Retén del resorte',
  'stepped spindle': 'Eje escalonado', 'tapered seat': 'Asiento cónico',
  'tension spring': 'Resorte de tracción', 'through pin': 'Pasador transversal',
}

export function setupWipers(active) {
  const group = id => active.systems.find(g => g.userData.id === id)
  const lip = group('wiperL').meshes.find(m => m.userData.part === 'contact lip')
  active.arm = lip.parent
  active.rest = active.arm.quaternion.clone()
  const pane = group('glass').meshes.find(m => m.userData.part === 'Windshield')
  pane.material = pane.material.clone()
  Object.assign(pane.material, { transparent: true, opacity: .22, depthWrite: false })
  pane.material.color.setHex(0x94bdd4)
  for (const { meshes } of active.systems) {
    for (const { userData } of meshes) userData.part = labels[userData.part] ?? userData.part
  }
}
