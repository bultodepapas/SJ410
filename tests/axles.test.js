import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {AnimationMixer,LoopOnce} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {axleSpeeds,axleView} from '../web/src/axles.js'
import {internalSystems} from '../web/src/internals.js'
import record from '../docs/ejes/datos/ejes.json' with {type:'json'}
import drive from '../docs/ejes/datos/banco.json' with {type:'json'}
import contacts from '../docs/ejes/datos/contacts.json' with {type:'json'}
import bank from '../docs/ejes/datos/SJ413Q_1984_Ejes_R59.json' with {type:'json'}
import vehicle from '../docs/ejes/datos/vehiculo.json' with {type:'json'}

const near=(x,y,tol=.00008)=>assert.ok(Math.abs(x-y)<tol,x+' ≠ '+y)
const phase=(q,axis,theta)=>{
  const delta=2*Math.atan2(q[axis],q.w)-theta
  near(Math.atan2(Math.sin(delta),Math.cos(delta)),0)
}

test('los puentes de R59 conservan su identidad y sus uniones estriadas',async()=>{
  assert.equal(bank.input,vehicle.sha256)
  assert.deepEqual(bank.owner_photos,{})
  assert.equal(record.scene,bank.scene)
  assert.equal(record.frames.length,481)
  assert.equal(contacts.frames.length,39)
  assert.ok(contacts.comparisons>38000)
  assert.deepEqual(contacts.moving,{})
  for(const samples of Object.values(contacts.gaps_mm)){
    assert.equal(samples.length,27)
    for(const [,gap] of samples)assert.ok(gap>0 && gap<.003)
  }
  const bytes=await readFile(new URL('../web/public/model/axles.glb',import.meta.url))
  const {scene,animations:[clip]}=await new GLTFLoader().parseAsync(
    bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'')
  const groups=internalSystems(scene)
  const meshes=groups.flatMap(g=>g.meshes)
  const parts=new Map(meshes.map(m=>[m.userData.part,m]))
  assert.equal(parts.size,344)
  assert.equal(parts.size,bank.meshes)
  assert.deepEqual(Object.fromEntries(meshes.map(m=>[m.userData.part,m.userData.family])),record.components)
  for(const [key,obj] of parts)assert.equal(obj.userData.system,drive.components[key])
  const mixer=new AnimationMixer(scene)
  const action=mixer.clipAction(clip).setLoop(LoopOnce,1)
  action.clampWhenFinished=true
  near(clip.duration,20)
  const nodes=new Map()
  scene.traverse(o=>nodes.set(o.name,o))
  const node=n=>nodes.get('E59__'+n.replaceAll(' ','_'))
  for(const [id,label,n] of [['R','trasero',26],['F','delantero',22]]){
    for(const side of ['L','R']){
      const tag=id+side
      assert.deepEqual(contacts.splines[tag],{
        teeth:n,samples:73,step_mm:.5,hits:[],half_pitch_blocked:true
      })
      const spindle=node('Semieje '+tag)
      for(const part of ['Palier','Planetario','Estrías interiores','Estriado de salida','Brida del cubo']){
        const m=parts.get(part+' '+tag)
        assert.ok(m.parent===spindle,part)
        if(part.startsWith('Estr'))assert.equal(m.userData.splines,n)
        if(part==='Planetario')assert.equal(m.userData.teeth,16)
      }
      if(id==='F')for(let i=1;i<=6;i++)assert.ok(parts.get('Bola '+tag+' '+i).parent===spindle)
    }
    for(const detail of ['side','cross','final','bearing','spline','all']){
      const {show}=axleView(id,detail)
      const selected=meshes.filter(m=>show(m.userData))
      assert.ok(selected.length>=3,detail)
      assert.ok(selected.every(m=>m.userData.axle===id))
      if(detail==='spline'){
        assert.equal(selected.length,3)
        assert.ok(selected.every(m=>m.parent===node('Semieje '+id+'R')))
      }
      if(detail==='side')assert.equal(selected.filter(m=>m.userData.teeth===10).length,4)
    }
    const read=axleSpeeds(clip,id)
    for(const [i,expected] of [[20,20,20],[14.4,20,25.6],[25.6,20,14.4],[0,20,40],[40,20,0],[20,0,-20]].entries())
      read(i*80+41).forEach((rpm,k)=>near(rpm,expected[k],.002))
    action.reset().play()
    const carrier=node('Caja '+label)
    for(const [f,l,r,c,sat] of record.frames){
      mixer.setTime((f-1)/24)
      near(c,(l+r)/2)
      near(10*sat,-16*(l-c))
      phase(node('Semieje '+id+'L').quaternion,'z',-l)
      phase(node('Semieje '+id+'R').quaternion,'z',-r)
      phase(carrier.quaternion,'z',-c)
      phase(node('Eje de ataque '+label).quaternion,'x',-43/11*c)
      for(const [name,sign] of [['Satélites',1],['Satélite superior',-1]]){
        for(const [suffix,axis] of [['','y'],[' X','x']]){
          const spider=node(name+' '+label+suffix)
          assert.ok(spider.parent===carrier)
          phase(spider.quaternion,axis,sat*sign)
        }
      }
      for(const [tag,[key,ri,pitch,radius]] of Object.entries(drive.bearings)){
        if(!tag.endsWith(id+'L')&&!tag.endsWith(id+'R'))continue
        const spin=key.startsWith('carrier')?c:key.endsWith('L')?l:r
        const cage=spin*ri/(2*pitch)
        phase(node('Jaula '+tag).quaternion,'z',-cage)
        for(let i=1;i<=14;i++)phase(node('Rodillo '+tag+' '+i).quaternion,'z',pitch/radius*cage)
      }
    }
  }
})
