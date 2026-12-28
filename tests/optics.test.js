import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { applyLamp, channels, toggleLamp } from '../web/src/lamps.js'

const read = name => readFile(new URL('../'+name,import.meta.url))
const report = async name => JSON.parse(await read('docs/opticas/datos/'+name+'.json'))
const lamps = await report('opticas')

test('R44 sustituye 38 piezas por 168 en el frente y conserva la clasificación del resto', async () => {
  const systems = await report('sistemas')
  const base = JSON.parse(await read('docs/electricidad/datos/sistemas.json'))
  const copy = await report('SJ413Q_1984_R44')
  assert.deepEqual(copy.owner_photos,{})
  assert.equal(copy.frame,31)
  assert.equal(copy.input,JSON.parse(await read('docs/electricidad/datos/vehiculo.json')).sha256)
  assert.equal(lamps.removed.length,38)
  for (const k of lamps.removed) {
    assert.equal(base[k],'front')
    delete base[k]
  }
  assert.equal(Object.keys(lamps.physical).length,168)
  for (const {object,bad,volume_mm3} of Object.values(lamps.physical)) {
    assert.equal(systems[object],'front')
    if (bad!==undefined) {
      assert.equal(bad,0)
      assert.ok(volume_mm3>0)
    }
    delete systems[object]
  }
  assert.deepEqual(systems,base)
})

test('disipadores, tres conductores H4 independientes y matrices de 18 celdas por lado',async () => {
  const {contacts}=await report('contactos')
  const hit = name => contacts['R44 / '+name]
  for (const side of ['I','D']) {
    for (let i=1;i<=3;i++) {
      assert.deepEqual(hit('Faro '+side+' vía '+i),['R44 / Cuerpo H4 '+side,'R44 / Funda de faro '+side])
      for (let col=1;col<=6;col++) {
        const suffix = side+' '+i+'-'+col
        for (const target of ['Copa ','LED ']) {
          const list=hit(target+suffix)
          assert.equal(list.length,1)
          assert.match(list[0],/^R17 \/ LED backplate/)
        }
      }
    }
    assert.ok(hit('Guardapolvo '+side).some(n=>n.includes('steel bucket')))
    assert.ok(hit('Latiguillo '+side).includes('R44 / Conector auxiliar '+side))
    for(const j of [-1,1]) assert.ok(!hit('Aleta partida '+side+j).some(n=>n.includes('Auxiliary stay')))
  }
  const {points} = await report('proyeccion')
  const validation=points.filter(p=>!p.fit)
  assert.equal(validation.length,2)
  assert.ok(validation.every(p=>p.name.startsWith('defensa') && p.error_px < 8))
})

test('se conservan los siete canales en Three.js y se recupera la opacidad al apagar',async () => {
  const data=await read('web/public/model/sj413q.glb')
  const {scene}=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(
    data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'')
  const seen=new Set()
  scene.traverse(o=>{
    const m=o.material
    if (!m?.userData.lamp) return
    const id=m.userData.lamp
    seen.add(id)
    assert.ok(lamps.channels[id].length)
    if (m.name.includes('beam cover') || m.name.includes('Dichroic')) assert.ok(m.transparent)
    applyLamp(m,false)
    const opacity=m.opacity
    applyLamp(m,true)
    assert.ok(m.emissiveIntensity>0)
    applyLamp(m,false)
    assert.equal(m.opacity,opacity)
    assert.equal(m.emissiveIntensity,0)
  })
  assert.deepEqual(seen,new Set(Object.keys(channels)))
  assert.equal(seen.size,7)
})

test('secuencia de Blender, conmutación de bajas y altas y apagado independiente',()=>{
  const on=new Set()
  for (const [t,list] of [[1,[]],[31,['halo']],[55,['low']],[79,['high']],[103,['halo','high','pods']],[127,['pods']]]) {
    for (const id of list) toggleLamp(on,id)
    for(const f of [t,Math.min(t+12,127),Math.min(t+23,127)]) {
      assert.deepEqual([...on].sort(),lamps.animation[f])
    }
  }
})
