import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {AnimationMixer,LoopOnce} from 'three'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {internalSystems} from '../web/src/internals.js'

import {addTyres} from '../web/src/chain.js'
import {freewheelView} from '../web/src/freewheel.js'
import chain from '../docs/cadena/datos/SJ413Q_1984_Cadena_R61.json' with {type:'json'}
import base from '../docs/libres/datos/puente.json' with {type:'json'}
import hub from '../docs/libres/datos/SJ413Q_1984_RuedaLibre_R62.json' with {type:'json'}
import contacts from '../docs/libres/datos/contactos.json' with {type:'json'}
import movement from '../docs/libres/datos/movimiento.json' with {type:'json'}

import mounting from '../docs/libres/datos/montaje.json' with {type:'json'}

function near(a,b,tol=.00006) {
  assert.ok(Math.abs(a-b)<tol,a+' ≠ '+b)
}
function phase(o,axis,expected){
  const q=o.quaternion
  const d=2*Math.atan2(q[axis],q.w)-expected
  near(Math.atan2(Math.sin(d),Math.cos(d)),0,.00012)
}
async function glb(file){
  const data=await readFile(new URL('../web/public/model/'+file+'.glb',import.meta.url))
  return new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(
    data.buffer.slice(data.byteOffset,data.byteOffset+data.length),'')
}

const {poses}=movement
test('R62 conserva el puente y detecta un desfase de medio diente a ambos lados',()=>{
  assert.equal(base.input,chain.sha256)
  assert.equal(hub.input,base.sha256)
  assert.equal(hub.meshes-base.meshes,140)
  assert.deepEqual(hub.owner_photos,{})
  assert.equal(Object.keys(mounting).length,4)
  for(const side of ['FL','FR']){
    for(const [a,b] of [['Junta interior','Brida perforada'],['Extensión exterior','Muñón']])
      assert.deepEqual(mounting[a+' '+side+' / '+b+' '+side],[1,53,91,121,151,186,331,373,481])
  }
  assert.equal(contacts.poses.length,95)
  assert.deepEqual(contacts.hits,{})
  assert.deepEqual(contacts.negative,{FL:true,FR:true})
  for(const [frame,mm] of contacts.poses)near(mm,12*poses[frame-1][1])
})

test('R62 verifica dos mandos, ambos caminos de giro y la liberación en 481 poses',async()=>{
  const [{scene,animations:[clip]},vehicle]=await Promise.all(['freewheel','sj413q'].map(glb))
  addTyres(scene,vehicle)
  const groups=internalSystems(scene)
  assert.equal(groups.length,8)
  const parts=groups.flatMap(g=>g.meshes)
  const nodes=new Map()
  scene.traverse(o=>nodes.set(o.name,o))
  const mixer=new AnimationMixer(scene)
  const action=mixer.clipAction(clip).setLoop(LoopOnce,1).play()
  action.paused=true
  assert.equal(poses.length,481)
  for(const id of ['FL','FR']){
    const {show}=freewheelView(id,'dial')
    assert.equal(parts.filter(o=>show(o.userData)).length,70)
  }
  for(const [frame,k,wheel,axle] of poses){
    action.time=(frame-1)/30
    mixer.update(0)
    phase(nodes.get('T59__Caja_delantero'),'z',-axle)
    phase(nodes.get('T59__Eje_de_ataque_delantero'),'x',-43/11*axle)
    if(k===1)near(wheel-axle,-2*Math.PI)
    if(k===0)near(axle,frame<=91?0:-4*Math.PI)
    if(k>0&&k<1)near(wheel,frame<151?-2*Math.PI:-6*Math.PI)
    for(const id of ['FL','FR']){
      const find=name=>nodes.get(name+'_'+id)
      phase(find('C61__Rueda'),'z',-wheel)
      phase(find('F62__Palier'),'z',-axle)
      phase(find('T59__Semieje'),'z',-axle)
      phase(find('F62__Selector'),'y',-k*Math.PI/2)
      for(const name of ['Manga','Seguidor'])near(find('F62__'+name).position.y*1000,-12*k,.0002)
      near(find('F62__Resorte_de_compresión').scale.y,1+12*k/15.1)
    }
  }
})
