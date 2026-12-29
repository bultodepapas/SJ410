import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {AnimationMixer,LoopOnce,Vector3,Box3} from 'three'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {powertrain,corners,stateAt} from '../web/src/chain.js'
import {internalSystems} from '../web/src/internals.js'
import motion from '../docs/cadena/datos/motion.json' with {type:'json'}
import measurements from '../docs/cadena/datos/audit.json' with {type:'json'}
import bank from '../docs/cadena/datos/SJ413Q_1984_Cadena_R61.json' with {type:'json'}
import source from '../docs/cadena/datos/base.json' with {type:'json'}
import car from '../docs/ejes/datos/vehiculo.json' with {type:'json'}

function near(a,b,tol=.00006) {
  assert.ok(Math.abs(a-b)<tol,a+' ≠ '+b)
}
const tau=2*Math.PI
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

test('R61 une el volante, la distribución, los palieres y las cuatro ruedas en 4001 poses',async()=>{
  const inputs=await Promise.all(['chain','engine','caja64','sj413q','freewheel'].map(glb))
  const {scene,animations:[clip],sync}=powertrain(...inputs)
  const groups=internalSystems(scene)
  const parts=groups.flatMap(g=>g.meshes)
  assert.equal(parts.filter(o=>o.userData.part==='Volante de inercia').length,1)
  const mixer=new AnimationMixer(scene)
  const action=mixer.clipAction(clip).setLoop(LoopOnce,1).play()
  action.paused=true
  const nodes=new Map()
  scene.traverse(o=>nodes.set(o.name,o))
  const find=n=>nodes.get(n.replaceAll(' ','_'))
  const wheelNodes=corners.map(tag=>find('C61__Rueda '+tag))
  const witness=wheelNodes.map((node,i)=>{
    const wheel=find(corners[i].toLowerCase())
    let radius=0,mesh,index
    wheel.traverse(o=>{
      if(!o.isMesh)return
      const p=o.geometry.attributes.position
      for(let j=0;j<p.count;j+=97){
        const point=node.worldToLocal(o.localToWorld(new Vector3().fromBufferAttribute(p,j)))
        if(Math.hypot(point.x,point.y)>radius){
          radius=Math.hypot(point.x,point.y)
          mesh=o
          index=j
        }
      }
    })
    near(radius,.354,.004)
    const point=()=>mesh.localToWorld(new Vector3().fromBufferAttribute(mesh.geometry.attributes.position,index))
    return {wheel,point,local:node.worldToLocal(point())}
  })
  const tooth=find('S53__Diente 01')
  const p=new Vector3()
  const previous=new Vector3()
  let prev
  for(let k=0;k<=4000;k++){
    action.time=clip.duration*k/4000
    mixer.update(0)
    const t=sync(k/4000)
    const a=t.theta
    phase(find('S53__Ángulo de cigüeñal'),'x',a)
    phase(find('T59__Volante'),'x',a)
    phase(find('S53__Media velocidad'),'x',a/2)
    phase(find('S53__Eje distribuidor'),'y',-a/2)
    phase(find('S53__Eje del alternador'),'x',a*61/29)
    for(const [i,id] of [1,3,4,2].entries()){
      const z=38.5*Math.cos(a-i*Math.PI)
      const y=-38.5*Math.sin(a-i*Math.PI)
      const h=275+z+Math.sqrt(109**2-y**2)
      const pin=find('S53__Corredera '+id).position
      const crank=find('S53__Cabeza de biela '+id).position
      near(pin.y*1000,h,.011)
      near(pin.distanceTo(crank)*1000,109,.011)
      if(t.fired===id){
        for(const side of ['admisión','escape'])near(find('S53__Carrera de '+side+' '+id).position.length(),0)
        assert.ok(find('S53__Arco '+id).scale.x>.001,[k,t.angle,id,find('S53__Arco '+id).scale.x].join(' '))
      }
    }
    p.copy(tooth.position)
    if(k)near(p.distanceTo(previous)*1000,(a-prev)*20*9.525/tau,.01)
    previous.copy(p)
    prev=a
    for(const [i,tag] of corners.entries()){
      const series=motion.wheels[tag],j=Math.min(799,Math.floor(k/5))
      const val=series[j]+(k/5-j)*(series[j+1]-series[j])
      phase(wheelNodes[i],'z',-val)
      if(i<2){
        const k0=Math.min(1,Math.max(0,(k-2765)/30))
        const stroke=k0*k0*(3-2*k0)
        near(find('F62__Manga '+tag).position.y*1000,-12*stroke,.0002)
        phase(find('F62__Selector '+tag),'y',-stroke*Math.PI/2)
        if(k>=2795){
          const body=find('F62__Base '+tag),core=find('F62__Núcleo '+tag)
          body.updateWorldMatrix(true,false)
          core.updateWorldMatrix(true,false)
          for(const [j,n] of body.matrixWorld.elements.entries())near(n,core.matrixWorld.elements[j])
        }
      }
      if(k%25===0){
        const {point,local}=witness[i]
        const expected=local.clone().applyAxisAngle(new Vector3(0,0,1),-val)
        expected.x+=i<2?0:2.03
        near(point().distanceTo(expected),0,.00001)
      }
      if([0,561,1360,1780,2800,2961,3361].includes(k)){
        const center=new Box3().setFromObject(witness[i].wheel,true).getCenter(new Vector3())
        near(center.x,i<2?0:2.03,.0001)
        near(center.y,0,.0001)
      }
      if(i>=2 || k<=2800){
        phase(find('T59__Semieje '+tag),'z',i<2?0:-val)
      }else{
        phase(find('T59__Semieje '+tag),'z',series[560]-val)
      }
      if(i<2)near(val,motion.wheels['R'+tag[1]][j]+(k/5-j)*
        (motion.wheels['R'+tag[1]][j+1]-motion.wheels['R'+tag[1]][j]))
    }
  }
  for(const [index,sign] of [0,1,1,1,1,1,-1,1,1,0].entries()){
    const a=stateAt((400*index+105)/4000)
    const b=stateAt((400*index+265)/4000)
    const delta=b.turns.map((v,i)=>v-a.turns[i])
    for(const v of delta)assert.equal(Math.sign(v),sign)
    if(sign)near((delta[2]+delta[3])/2,(b.theta-a.theta)/tau/b.ratio)
  }
})

test('R61 mantiene el montaje documentado al reabrir en Blender',()=>{
  assert.equal(bank.input,source.sha256)
  assert.equal(source.input,car.sha256)
  assert.deepEqual(bank.owner_photos,{})
  assert.equal(motion.verified.length,105)
  assert.equal(measurements.cycle.length,241)
  assert.ok(Math.min(...measurements.cycle.flatMap(row=>row[2]))>1.69)
  assert.deepEqual(measurements.cycle.flatMap(row=>row[3]),[3,4,2,1])
  for(const pair of Object.keys(measurements.contacts))
    assert.match(pair,/^Flywheel register \/ Volante de inercia$|^Brida perforada ([FR][LR]) \/ \1 · Six paired spokes and drop centre$/)
  for(const [f,a,b] of measurements.clutch){
    assert.ok(a>-.0001 && b>-.0001)
    if(f>=441&&f<=681){near(a,0);near(b,0)}
  }
  for(const [f,id,,,gap] of measurements.wheels){
    const free=id.startsWith('F')?4*(1-Math.max(0,Math.min(1,(f-2766)/30))):0
    near(gap,free+Number(id.startsWith('F'))*3,.0002)
  }
  const closure=measurements.wheels.filter(([f,id])=>id==='FL' && f>=2766 && f<=2796)
  assert.equal(closure.length,31)
  near(closure[0][4]-5.8,1.2,.0002)
  near(closure.at(-1)[4]-5.8,-2.8,.0002)
  for(const entry of Object.values(motion.mounts)){
    assert.equal(entry.studs.length,5)
    for(const [x,z] of entry.studs)near(Math.hypot(x,z)*2000,139.7,.002)
  }
})
