import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { rearOpening } from '../web/src/tailgate.js'

const read = file => readFile(new URL('../'+file,import.meta.url))
const report = async key => JSON.parse(await read('docs/porton/datos/'+key+'.json'))
const d = await report('porton')

test('R42 abre en F31 con 54 piezas nuevas del portón y sin imágenes incrustadas', async () => {
  const [copy,car,systems] = await Promise.all(['SJ413Q_1984_R42','vehiculo','sistemas'].map(report))
  assert.equal(copy.sha256,car.sha256)
  assert.equal(copy.frame,31)
  assert.deepEqual(copy.owner_photos,{})
  assert.equal(d.retired.length,7)
  for(const n of d.retired) assert.ok(!(n in systems))
  assert.equal(Object.keys(d.geometry).length,54)
  for(const [name,r] of Object.entries(d.geometry)){
    assert.equal(systems['R42 / '+name],'tail')
    assert.ok(r.volume_mm3>0)
    assert.equal(r.bad,0)
  }
  assert.ok(d.geometry['Piel estampada'].volume_mm3 < 600000)
  assert.equal(d.geometry['Panel interior'].euler,-14)
  assert.deepEqual(d.contacts['Plato del repuesto'],['Cartela 0','Cartela 1'])
  assert.deepEqual(d.contacts['Contrachapa'],[])
  assert.deepEqual(d.contacts['Panel interior'],[])
})

test('Blender libera el cierre antes del giro y sube la luneta sin atravesar el repuesto', () => {
  assert.equal(d.motion.length,69)
  for (const [f,press,gate,hatch,contact,blocked] of d.motion) {
    assert.equal(contact+blocked,0,'F'+f)
    if(f===87) assert.ok(press>5.99 && gate===0)
    if(hatch!==0) {
      // F127–128 solapan el inicio del cierre del portón con el final del descenso.
      assert.ok(gate > (f<=126 ? 1.81 : 1.75))
    }
  }
  assert.deepEqual(d.motion.at(-1),[148,0,0,0,0,0])
})

test('Three.js mantiene los dos ejes, las hojas fijas y el recorrido del pulsador',async()=>{
  const data=await read('web/public/model/sj413q.glb')
  const {scene}=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(
    data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'')
  const group=scene.getObjectByName('tail')
  const move=rearOpening(group)
  const parts = new Map()
  group.traverse(o=>{
    if (o.isMesh) parts.set(o.material.userData.tailMotion,o)
  })
  assert.deepEqual([...parts.keys()].sort(),['fixed','lower','release','upper'])
  const toWeb=([x,y,z])=>new Vector3(x,z,-y).multiplyScalar(.001)
  const lower=toWeb(d.gatePivot), upper=toWeb(d.glassPivot)
  const local = new Map()
  for (const [key,m] of parts){
    local.set(key,m.worldToLocal((key==='upper'?upper:lower).clone()))
  }
  let previous=0
  for(const t of [...Array.from({length:43},(_,i)=>i),34,25,12,2,0]){
    const closing = t < previous
    move(t/42,closing)
    previous=t
    scene.updateMatrixWorld(true)
    const [,press,gate,hatch]=d.motion[t]
    for (const [key,m] of parts){
      const p=m.localToWorld(local.get(key).clone())
      const expected=key==='upper'?upper:lower
      const angle=key==='fixed'?0:key==='upper'?-hatch:gate
      assert.ok(Math.abs(m.rotation[key==='upper'?'z':'y']-angle)<1e-6)
      const offset=key==='release' && !closing ? press : 0
      assert.ok(Math.abs(p.distanceTo(expected)*1000-offset)<.001,key+' F'+(80+t))
    }
  }
})
