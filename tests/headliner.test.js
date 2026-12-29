import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { Raycaster, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { indexVehicle } from '../web/src/pieces.js'

const read = file => readFile(new URL('../'+file,import.meta.url))
const report = async name => JSON.parse(await read('docs/techo/datos/'+name+'.json'))
const panel='Hardtop / headliner'
const prefix='Roof / R54 / '

test('R54 conserva los sistemas de R53 y comparte el techo de la escena 24',async()=>{
  const src=JSON.parse(await read('docs/sincronia/datos/vehiculo.json'))
  const before=JSON.parse(await read('docs/sincronia/datos/sistemas.json'))
  const [after,copy,studio,diff]=await Promise.all(
    ['sistemas','SJ413Q_1984_R54','estudio','comparacion'].map(report))
  assert.equal(copy.input,src.sha256)
  assert.deepEqual(copy.owner_photos,{})
  assert.equal(copy.frame,31)
  assert.equal(studio.scene,'R54 / 24 · Techo interior')
  assert.equal(studio.frame,31)
  assert.deepEqual(diff.revisados,[panel])
  assert.equal(diff.iguales+1,src.objects)
  assert.equal(diff.nuevos.length,20)
  assert.deepEqual(studio.shared.sort(),[panel,...diff.nuevos].sort())
  for(const [name,system] of Object.entries(before))assert.equal(after[name],system,name)
  for(const n of diff.nuevos)assert.ok(n.startsWith(prefix)&&after[n]==='roof')
})

test('el tapizado mantiene sus contactos y la tapa tiene nueve ranuras y cuatro avellanados',async()=>{
  const m=await report('montaje')
  assert.deepEqual(m.despues,m.antes)
  assert.equal(m.franjas.length,3)
  for (const row of m.franjas)assert.deepEqual(row.z_mm,[1264.6,1260,1264.6])
  assert.deepEqual(m.ranuras,Array(9).fill([null,1214]))
  assert.equal(m.geometria[prefix+'Slotted cover'].euler,2-2*13)
  for(const [name,o] of Object.entries(m.geometria)){
    assert.equal(o.abiertas,0,name)
    assert.equal(o.cruces,0,name)
  }
  const marks=await report('marcas')
  assert.equal(marks.cruces_oscuros.length,9)
  assert.ok(marks.diferencia_tercera_px<4)
})

test('el modelo interactivo mantiene los seis rebajes y el fondo visible tras la rejilla',async()=>{
  const data=await read('web/public/model/sj413q.glb')
  const {scene}=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(
    data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'')
  scene.updateMatrixWorld(true)
  const vehicle=indexVehicle(scene)
  const lookup=new Map([...vehicle.objects.values()].map(p=>[p.label,p]))
  const zAt=(name,x,y)=>{
    const p=lookup.get(name)
    assert.ok(p,name)
    const beam=new Raycaster(new Vector3(x/1000,1.14,-y/1000),new Vector3(0,1,0),0,.17)
    const hit=beam.intersectObjects([...p.batches].map(b=>b.mesh),false).find(h=>vehicle.find(h)===p)
    return hit && hit.point.y*1000
  }
  for(const x of [1610,1880,2200]){
    assert.ok(Math.abs(zAt(panel,x,0)-1260)<.5)
    for(const y of [-180,180])assert.ok(Math.abs(zAt(panel,x,y)-1264.6)<.6)
  }
  for(let i=-4;i<=4;i++){
    const x=1870+11.3*i
    assert.equal(zAt(prefix+'Slotted cover',x,486),undefined)
    assert.ok(Math.abs(zAt(prefix+'Acoustic backing',x,486)-1214)<.6)
  }
})

test('las medidas de la comparación cubren las trece fotos y separan la caja de la puerta',async()=>{
  const {muestras}=await report('medidas')
  const ids=new Set(Object.values(muestras).flatMap(o=>o.fotos))
  assert.deepEqual([...ids].sort(),Array.from({length:13},(_,i)=>String(i+1).padStart(2,'0')))
  assert.deepEqual(muestras['Tub inner wheel arch'].tamano_mm,[915,218,43])
  assert.deepEqual(muestras['Door inner skin'].tamano_mm,[940,1.4,432])
  assert.deepEqual(muestras['R42 / Piel estampada'].tamano_mm,[24,1178,362])
})
