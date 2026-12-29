import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { Raycaster, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { indexVehicle } from '../web/src/pieces.js'

const read = name => readFile(new URL('../'+name,import.meta.url))
const report = async name => JSON.parse(await read('docs/piso/datos/'+name+'.json'))
const panels = ['Cabin pan','Cabin pan.001']

test('R50 solo modifica las dos láminas del piso delantero en F31',async () => {
  const base = JSON.parse(await read('docs/escape/datos/vehiculo.json'))
  const copy = await report('SJ413Q_1984_R50')
  const diff = await report('comparacion')
  const studio = await report('estudio')
  assert.equal(copy.input,base.sha256)
  assert.deepEqual(copy.owner_photos,{})
  assert.equal(copy.frame,31)
  assert.equal(studio.frame,31)
  assert.deepEqual(studio.shared,panels)
  assert.equal(studio.scene,'R50 / 20 · Piso delantero')
  assert.equal(Object.keys(studio.views).length,5)
  assert.deepEqual(diff.revisados,panels)
  assert.equal(diff.iguales,base.objects-2)
  assert.deepEqual(await read('docs/piso/datos/sistemas.json'),await read('docs/escape/datos/sistemas.json'))
})

test('cada lámina está cerrada y conserva sus apoyos y los contactos previos',async () => {
  const {frame,vecinos,paneles} = await report('montaje')
  assert.equal(frame,31)
  assert.equal(vecinos,378)
  for (const [i,name] of panels.entries()) {
    const {antes,despues,cruces_propios,bocas_mm,contactos_antes,contactos_despues,sondas_mm:p} = paneles[name]
    assert.equal(cruces_propios,0)
    assert.equal(despues.errores,0)
    assert.equal(bocas_mm.length,i+1)
    assert.equal(despues.euler,antes.euler-2*bocas_mm.length)
    assert.deepEqual(contactos_despues,contactos_antes)
    assert.equal(contactos_despues.filter(n=>n.startsWith('Slide / foot')).length,4)
    assert.equal(p.correderas.length,36)
    assert.equal(p.travesaño.length,10)
    assert.ok([...p.correderas,...p.travesaño].every(v=>v[2]===262.5))
    assert.ok(p.apoyos_inferiores.every(v=>v[2]===241.5))
    assert.equal(p.aberturas.length,i+1)
    assert.ok(p.aberturas.every(v=>v[2]===null))
    assert.equal(p.nervios.length,11)
    assert.deepEqual(p.reverso.map(v=>v[2]),[256,256,256,256,248.4])
  }
})

test('el GLB conserva el fondo, las crestas y los huecos tras simplificar el piso',async () => {
  const data = await read('web/public/model/sj413q.glb')
  const {scene} = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(
    data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength),'')
  scene.updateMatrixWorld(true)
  const vehicle = indexVehicle(scene)
  const {paneles} = await report('montaje')
  for (const name of panels) {
    const piece = [...vehicle.objects.values()].find(p=>p.label===name)
    assert.equal(piece.group.userData.id,'body')
    const meshes = [...piece.batches].map(b=>b.mesh)
    const p = paneles[name].sondas_mm
    for (const [x,y,z] of [...p.fondo,...p.nervios,...p.aberturas]) {
      const beam = new Raycaster(new Vector3(x/1000,.32,-y/1000),new Vector3(0,-1,0),0,.12)
      const hit = beam.intersectObjects(meshes,false).find(h=>vehicle.find(h)===piece)
      if (z===null) assert.equal(hit,undefined,name+' abertura '+x)
      else assert.ok(hit && Math.abs(hit.point.y*1000-z)<.5,name+' en '+[x,y,z]+' → '+hit?.point.y)
    }
  }
})
