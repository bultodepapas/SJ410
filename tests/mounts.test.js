import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { Raycaster, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { indexVehicle } from '../web/src/pieces.js'

const read = file => readFile(new URL('../'+file,import.meta.url))
const report = async name => JSON.parse(await read('docs/anclajes/datos/'+name+'.json'))

test('R55 conserva los sistemas del techo y aísla las modificaciones en los anclajes',async()=>{
  const src=JSON.parse(await read('docs/techo/datos/vehiculo.json'))
  const before=JSON.parse(await read('docs/techo/datos/sistemas.json'))
  const [after,copy,studio,diff]=await Promise.all(
    ['sistemas','SJ413Q_1984_R55','estudio','comparacion'].map(report))
  assert.equal(copy.input,src.sha256)
  assert.deepEqual(copy.owner_photos,{})
  assert.equal(copy.frame,31)
  const vehicle=await report('vehiculo')
  assert.equal(copy.sha256,vehicle.sha256)
  assert.equal(copy.view_layer,vehicle.view_layer)
  assert.equal(copy.view_layer,src.view_layer)
  assert.equal(studio.scene,'R55 / 25 · Apoyos de carrocería')
  assert.equal(studio.despiece,'R55 / 25b · Despiece de un apoyo')
  assert.equal(diff.iguales+diff.revisados.length,src.objects)
  assert.equal(diff.nuevos.length,46)
  assert.deepEqual(studio.shared.sort(),[...diff.revisados,...diff.nuevos].sort())
  for(const [n,system] of Object.entries(before))assert.equal(after[n],system,n)
  for(const n of diff.nuevos)assert.ok(n.startsWith('R55 / ')&&after[n]==='frame')
})

test('seis cojines dobles, cuatro pernos y dos apoyos de piso ajustan con la carrocería en F31',async()=>{
  const m=await report('montaje')
  assert.deepEqual(m.nuevos,[])
  assert.ok(m.despues.length<m.antes.length)
  assert.equal(Object.keys(m.asientos).length,12)
  for(const [k,s] of Object.entries(m.asientos))assert.ok(s.holgura_mm>=0&&s.holgura_mm<=.05,k)
  const a=Object.values(m.estaciones).filter(p=>p.libre)
  assert.equal(a.length,6)
  for(const p of a){
    assert.deepEqual(p.libre,[null,null,null,null])
    assert.ok(Math.abs(p.contacto[1]-p.tab)<.05)
    assert.ok(Math.abs(p.apoyo_casquillo-p.cup)<.02)
  }
  assert.deepEqual(Object.values(m.estaciones).filter(p=>p.length).map(p=>p.length).sort(),[37,37,40,40])
  for(const p of Object.values(m.estaciones).filter(p=>p.length))assert.ok(p.tip>p.fondo)
  for(const [n,v] of Object.entries(m.geometria)){
    assert.equal(v.abiertas,0,n)
    assert.equal(v.cruces,0,n)
  }
})

test('el apoyo exterior se separa axialmente en el estudio y regresa a su posición',async()=>{
  const {traslados,poses}=await report('movimiento')
  assert.deepEqual(poses[1],poses[161])
  assert.equal(Object.keys(traslados).length,11)
  for(const [k,r] of Object.entries(traslados)){
    for(const frame of Object.values(poses))assert.deepEqual(frame[k].slice(0,2),poses[1][k].slice(0,2))
    assert.ok(Math.abs(poses[81][k][2]-poses[1][k][2]-r.traslado_mm)<.001,k)
  }
})

test('el GLB conserva los pasos de chapa, el tubo y el borde de los seis cojines',async()=>{
  const data=await read('web/public/model/sj413q.glb')
  const {scene}=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(
    data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'')
  scene.updateMatrixWorld(true)
  const vehicle=indexVehicle(scene)
  const byName=new Map([...vehicle.objects.values()].map(p=>[p.label,p]))
  const zAt=(name,x,y)=>{
    const part=byName.get(name)
    assert.ok(part,name)
    const ray=new Raycaster(new Vector3(x/1000,.159,-y/1000),new Vector3(0,1,0),0,.13)
    const hit=ray.intersectObjects([...part.batches].map(b=>b.mesh),false).find(h=>vehicle.find(h)===part)
    return hit && hit.point.y*1000
  }
  for(const p of Object.values((await report('montaje')).estaciones).filter(p=>p.libre)){
    for(const n of [p.plate,p.upper,p.pillow,p.sleeve])assert.equal(zAt(n,p.x,p.y),undefined,n)
    assert.ok(Math.abs(zAt(p.plate,p.x+24.6,p.y)-p.base)<.7,p.plate)
    assert.ok(Math.abs(zAt(p.upper,p.x+24.6,p.y)-p.tab)<.7,p.upper)
    assert.ok(Math.abs(zAt(p.sleeve,p.x+6.4,p.y)-p.cup)<.7,p.sleeve)
  }
})
