import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { Raycaster, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { indexVehicle } from '../web/src/pieces.js'

const read = file => readFile(new URL('../'+file,import.meta.url))
const report = async name => JSON.parse(await read('docs/consola/datos/'+name+'.json'))
const boots = ['Accordion gear boot','Accordion gear boot.001']

test('R51 conserva R50 fuera de la consola, las palancas, sus centros y el mapa de sistemas',async () => {
  const base = JSON.parse(await read('docs/piso/datos/vehiculo.json'))
  const copy = await report('SJ413Q_1984_R51')
  const diff = await report('comparacion')
  const studio = await report('estudio')
  assert.equal(copy.input,base.sha256)
  assert.deepEqual(copy.owner_photos,{})
  assert.equal(copy.frame,31)
  assert.equal(studio.frame,31)
  assert.equal(studio.scene,'R51 / 21 · Consola y palancas')
  assert.equal(studio.desnuda,'R51 / 21b · Túnel descubierto')
  assert.equal(diff.iguales+diff.revisados.length,base.objects)
  assert.equal(diff.revisados.length,25)
  assert.ok(diff.revisados.every(n=>studio.shared.includes(n)))
  for (const n of ['Tunnel top',...boots,'Gaiter sealing flange','Gaiter sealing flange.001']) {
    assert.ok(diff.revisados.includes(n))
  }
  assert.deepEqual(await read('docs/consola/datos/sistemas.json'),await read('docs/piso/datos/sistemas.json'))
})

test('las dos bases y sus ocho tornillos tienen pasos reales y el freno queda libre',async () => {
  const {asientos_mm:seats,muestras,geometria,despues,externos_nuevos} = await report('montaje')
  assert.equal(geometria['Tunnel top'].euler,-20)
  assert.equal(seats[0][2]-seats[1][2],52.5)
  for (const [i,n] of boots.entries()) {
    assert.deepEqual(muestras[n].centro,[null,null,null])
    assert.deepEqual(muestras[n].plano,Array(4).fill(seats[i][2]))
    assert.deepEqual(muestras[n].tornillos,Array(4).fill([null,null,null]))
  }
  for (const o of Object.values(geometria)) {
    if ('abiertas' in o) assert.equal(o.abiertas,0)
    assert.equal(o.cruces,0)
  }
  assert.ok(externos_nuevos.every(([,b])=>b==='Rear bulkhead'||b.startsWith('R26 / Centre / lower tab')))
  assert.ok(!despues.some(([,b])=>['Selector lever.001','Bent selector','Brake equalizer','Bowden housing'].includes(b)))
})

test('la virola sigue el fuelle en las seis marchas y vuelve al neutro',async () => {
  const {geometria,movimiento:states,bajo_fijo} = await report('montaje')
  assert.equal(geometria[boots[0]].poses,70)
  assert.ok(bajo_fijo)
  assert.ok(Object.keys(states).length>=100)
  assert.equal(new Set([1,19,103,187,271,355,439].map(f=>states[f].pos_mm.join())).size,7)
  assert.deepEqual(states[1].pos_mm,states[505].pos_mm)
  for (const r of Object.values(states)) {
    assert.ok(r.desvio_mm<.02)
    assert.equal(r.cruces,0)
    assert.ok(!r.roce&&!r.palanca_chapa&&!r.freno_chapa)
  }
})

test('el GLB de la carrocería mantiene ambos pasos rectangulares y la rampa hacia el bajo',async () => {
  const data=await read('web/public/model/sj413q.glb')
  const {scene}=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(
    data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'')
  scene.updateMatrixWorld(true)
  const vehicle=indexVehicle(scene)
  const piece=[...vehicle.objects.values()].find(p=>p.label==='Tunnel top')
  const meshes=[...piece.batches].map(b=>b.mesh)
  const zAt=(x,y)=>{
    const beam=new Raycaster(new Vector3(x/1000,.52,-y/1000),new Vector3(0,-1,0),0,.25)
    return beam.intersectObjects(meshes,false).find(hit=>vehicle.find(hit)===piece)?.point.y*1000
  }
  for(const [x,y] of [[769,0],[828,42],[710,-42],[1215,13],[1258,53],[1172,-27]]) {
    assert.ok(Number.isNaN(zAt(x,y)),'Paso obstruido en '+[x,y])
  }
  const heights=[871,941,996,1050,1117].map(x=>zAt(x,0))
  assert.ok(Math.abs(heights[0]-410)<1 && Math.abs(heights[4]-357.5)<1)
  assert.ok(heights.slice(1).every((z,i)=>z<heights[i]))
})
