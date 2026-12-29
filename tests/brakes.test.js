import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {internalSystems} from '../web/src/internals.js'
import {pedalRig,pedalView} from '../web/src/pedals.js'
import {brakeRig} from '../web/src/brakes.js'
import motion from '../docs/frenos/datos/frenos.json' with {type:'json'}
import audit from '../docs/frenos/datos/contactos.json' with {type:'json'}
import bench from '../docs/frenos/datos/SJ413Q_1984_Frenos_R68.json' with {type:'json'}
import original from '../docs/pedales/datos/SJ413Q_1984_Pedales_R66.json' with {type:'json'}

const raw=await readFile(new URL('../web/public/model/frenos68.glb',import.meta.url))
async function setup(){
  const {scene,animations:[clip]}=await new GLTFLoader().parseAsync(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength),'')
  return {scene,pedals:pedalRig(scene,clip),brakes:brakeRig(scene)}
}
function near(a,b,eps=.0003){
  assert.ok(Math.abs(a-b)<eps,a+' ≠ '+b)
}

test('R68 · holguras medidas en Blender y retorno de ambos ejes',()=>{
  assert.equal(bench.input,original.sha256)
  assert.deepEqual(bench.owner_photos,{})
  assert.equal(createHash('sha256').update(raw).digest('hex'),motion.glb)
  assert.equal(audit.clearances.length,121)
  assert.equal(audit.frames.length,25)
  for(const pair of Object.keys(audit.contacts)){
    assert.doesNotMatch(pair,/Pistón de pinza.*Puente flotante|Pista de tambor.*Plato portazapatas|Alma de zapata.*(Perno de ancla|Retén de zapata)|Bombín.*Separador de zapatas|Front friction pad.*Pistón de pinza/)
  }
  audit.clearances.forEach(([f,...gaps],j)=>{
    assert.equal(f,j+121)
    assert.equal(gaps.length,8)
    for(const [i,gap] of gaps.entries()){
      assert.ok(gap>-.001)
      if(!j)near(gap,i%2?.5:.2497,.001)
      if(j===60)near(gap,0,.005)
      if(j<60)assert.ok(gap>=audit.clearances[j+1][i+1]-.0001)
      near(gap,audit.clearances[120-j][i+1])
    }
  })
})

test('R68 · volumen desplazado, pinzas flotantes y bombines en 121 posiciones',async()=>{
  const {scene,pedals,brakes}=await setup()
  const obj=n=>scene.getObjectByName('P66__'+n)
  for(const [f,dx,dx2,u,opening,reserve] of motion.poses){
    pedals.set([.6,1-Math.abs(f-181)/60,.8])
    near(pedals.read().master,dx)
    near(360-1000*obj('Émbolo_Secundario').position.x,dx2)
    const {gap,stroke,contact}=brakes.read()
    near(stroke,opening)
    near(gap,.4994*(1-u))
    assert.equal(contact,u===1)
    near(Math.max(0,dx-motion.free)-reserve,(2*25.55**2*(.4994-gap)+4*11.1**2*stroke)/11.8**2)
    for(let i=0;i<4;i++){
      const p=obj('Pastilla_'+i).position
      near(p.length()*1000,.2497*u)
      near(obj('Empuje_'+i).position.x*1000,(i%2?1:-1)*opening)
      near(Math.abs(obj('Zapata_'+i).rotation.z),motion.maxAngle*u,.000002)
      if(i%2)near(p.clone().add(obj('Pastilla_'+(i-1)).position).length()*1000,0)
    }
  }
})

test('R68 · giro, contacto, detención y selección de las dos ruedas de cada eje',async()=>{
  const {scene,pedals,brakes}=await setup()
  const pieces=internalSystems(scene).flatMap(g=>g.meshes)
  for(const side of ['I','D']){
    for(const key of ['pads','rear','caliper','drum']){
      const visible=pieces.filter(o=>pedalView(key,side).show(o.userData))
      assert.ok(visible.length>20)
      for(const piece of visible)assert.equal(piece.userData.side,side,piece.name)
    }
  }
  const rotors=[]
  scene.traverse(o=>{if(o.userData.spin68)rotors.push(o)})
  assert.equal(rotors.length,4)
  pedals.set([0,0,0])
  brakes.toggle()
  brakes.tick(.1)
  for(const o of rotors)near(o.quaternion.w,Math.cos(.14))
  pedals.set([0,.85,0])
  for(let j=0;j<60;j++)brakes.tick(1/60)
  assert.ok(brakes.read().spinning)
  pedals.set([0,1,0])
  for(let j=0;j<60;j++)brakes.tick(1/60)
  assert.ok(!brakes.read().spinning)
  brakes.toggle()
  assert.ok(!brakes.read().spinning)
  pedals.set([0,0,0])
  assert.ok(!brakes.read().contact&&!brakes.read().spinning)
})
