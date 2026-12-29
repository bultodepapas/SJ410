import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {AnimationMixer,LoopOnce,Vector3} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {internalSystems} from '../web/src/internals.js'
import {pedalRig,pedalView} from '../web/src/pedals.js'
import motion from '../docs/pedales/datos/movimiento.json' with {type:'json'}
import contacts from '../docs/pedales/datos/contactos.json' with {type:'json'}
import bench from '../docs/pedales/datos/SJ413Q_1984_Pedales_R66.json' with {type:'json'}
import base from '../docs/pedales/datos/base.json' with {type:'json'}
import drive from '../docs/caja/datos/SJ413Q_1984_Caja_R64.json' with {type:'json'}
import car from '../docs/suspension/datos/vehiculo.json' with {type:'json'}

const raw=await readFile(new URL('../web/public/model/pedals.glb',import.meta.url))
const load=()=>new GLTFLoader().parseAsync(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.length),'')
function near(actual,expected,eps=.0003){
  assert.ok(Math.abs(actual-expected)<eps,actual+' ≠ '+expected)
}
test('R66 deriva de los pedales de F31 y de la prensa R64',()=>{
  assert.equal(bench.input,drive.sha256)
  assert.equal(base.input,car.sha256)
  assert.equal(motion.base,base.sha256)
  assert.equal(createHash('sha256').update(raw).digest('hex'),motion.glb)
  assert.deepEqual(bench.owner_photos,{})
  assert.equal(contacts.frames.length,73)
  for(const mm of Object.values(contacts.clearance))assert.ok(mm>3.5)
  const intermittent=Object.entries(contacts.contacts).filter(([,v])=>v.length<73)
  assert.deepEqual(intermittent.map(([key])=>key),['Pestaña de freno / Vástago STOP'])
  for(const name of Object.keys(contacts.contacts))
    assert.doesNotMatch(name,/Piso del conductor|Mamparo del conductor|Pedal pivot|Pedal brace|Brida de bomba|Cilindro maestro|Labio del sector|Mariposa|Venturi/)
})

test('Las 361 poses de Blender y los tres mandos independientes producen el mismo movimiento',async()=>{
  const {scene,animations:[clip]}=await load()
  const baseline=await load()
  const mixer=new AnimationMixer(baseline.scene)
  const action=mixer.clipAction(baseline.animations[0]).setLoop(LoopOnce,1).play()
  action.paused=true
  near(clip.duration,12)
  const rig=pedalRig(scene,clip)
  const groups=internalSystems(scene)
  assert.equal(groups.length,10)
  const names=new Map()
  baseline.scene.traverse(o=>names.set(o.name,o))
  const nodes=[]
  scene.traverse(o=>{if(o.userData.pedal66)nodes.push(o)})
  assert.equal(nodes.length,Object.keys(motion.motion).length)
  for(const view of ['board','clutch','brake','gas','lights','pads','rear','cabin','cables']){
    const {show}=pedalView(view)
    assert.ok(groups.flatMap(g=>g.meshes).some(o=>show(o.userData)),view)
  }
  const lookup=n=>scene.getObjectByName('P66__'+n)
  const v=new Vector3()
  const link=lookup('Varilla_de_empuje')
  const length=link.scale.y
  for(const [f,c,b,g,dc,release,master,service,lit,da,a1,a2] of motion.poses){
    const t=(f-1)/60
    rig.set([1,3,5].map(mid=>Math.max(0,1-Math.abs(t-mid))))
    action.time=(f-1)/30
    mixer.update(0)
    for(const o of nodes){
      const q=names.get(o.name)
      near(o.position.distanceTo(q.position),0,.000001)
      near(o.quaternion.angleTo(q.quaternion),0,.0012)
      near(o.scale.distanceTo(q.scale),0,.0001)
    }
    const p=rig.read()
    near(p.bearing,release)
    near(p.master,master)
    near(p.gas,a1)
    near(p.second,a2)
    assert.equal(p.lights,lit)
    for(const [i,n] of [c,b,g].entries())near(-p.pedal[i],n)
    near(lookup('Alma_de_embrague').scale.y,78+dc)
    near(lookup('Alma_del_acelerador').scale.y,78+da)
    near(lookup('Pastilla_0').position.length()*1000,.2497*service)
    near(link.scale.y,length)
    for(const [wire,lever,h] of [['Alma_de_embrague','Embrague',27],['Alma_del_acelerador','Acelerador',188]]){
      const tip=lookup(wire).localToWorld(v.set(0,.001,0)).clone()
      const end=lookup(lever).localToWorld(v.set(0,h*.001,0))
      near(tip.distanceTo(end)*1000,0,.002)
    }
  }
})

test('Pisar, combinar y soltar no arrastra los otros dos mandos',async()=>{
  const {scene,animations:[clip]}=await load()
  const rig=pedalRig(scene,clip)
  rig.set([.2,.0,.1])
  near(rig.read().bearing,0)
  near(rig.read().gas,10)
  for(const c of [1,.5,0])for(const b of [1,.5,0])for(const g of [1,.5,0]){
    rig.set([c,b,g])
    const p=rig.read()
    near(p.bearing,motion.poses[60*c][5])
    near(p.master,motion.poses[120+60*b][6])
    assert.equal(p.lights,b!==0)
    near(p.gas,motion.poses[240+60*g][10])
    near(p.second,motion.poses[240+60*g][11])
  }
})
