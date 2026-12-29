import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {AnimationMixer, LoopOnce, Vector3} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {trials,reading,coupledParts,gatePositions,selectedGears} from '../web/src/driveline.js'
import {internalSystems} from '../web/src/internals.js'
import support from '../docs/caja/datos/montaje.json' with {type:'json'}
import fit from '../docs/caja/datos/contactos.json' with {type:'json'}
import report from '../docs/ejes/datos/banco.json' with {type:'json'}

function near(a,b,epsilon=.00006){
  assert.ok(Math.abs(a-b)<epsilon,a+' ≠ '+b)
}

test('veintiocho pares dentados completan un paso sin atravesarse',()=>{
  assert.deepEqual(report.cases,trials)
  assert.equal(report.roll.length,28)
  assert.equal(report.tests.length,264)
  for(const {pair,steps,hits} of report.roll){
    assert.equal(steps,36)
    assert.deepEqual(hits,[],pair.join(' / '))
    for(const key of [pair.join(' / '),pair.slice().reverse().join(' / ')])
      assert.equal(report.contacts[key],undefined,key)
  }
  for (const pair of Object.keys(report.contacts)) {
    assert.doesNotMatch(pair,/Bola de (bloqueo|retención)|Pasador de bloqueo|Dedo .*Rodamiento|Cazoleta .*Cruceta|Plato de presión .*Dedo|Punta .*Labio|Apoyo del diafragma .*Dedo/)
    assert.doesNotMatch(pair,/Dedo \d+ \/ Dedo|Dedo \d+ \/ Oreja|Dientes del manguito .* \/ Dientes de acople|Núcleo 4x4 \/ Brida/)
  }
  // El nudo y los dos pasadores cortos comparten plano y padre rígido.
  const intermittent=Object.keys(report.contacts).filter(pair=>report.contacts[pair].length<230 &&
    !/^Nudo (trasero|delantero) \/ Pasador corto \1 -?1$/.test(pair))
  assert.deepEqual(intermittent.sort(),['Forro del plato / Plato de presión','Superficie de fricción / Forro del volante'])
})

test('801 poses del GLB mantienen el embrague, el cambio, los cardanes y los diferenciales',async()=>{
  const bytes=await readFile(new URL('../web/public/model/caja64.glb',import.meta.url))
  const {scene,animations:[clip]}=await new GLTFLoader().parseAsync(
    bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'')
  const groups=internalSystems(scene)
  assert.equal(groups.length,11)
  const parts=new Map(groups.flatMap(g=>g.meshes.map(m=>[m.userData.part,m])))
  assert.equal(parts.size,990)
  assert.deepEqual(support.previous,report.components)
  assert.equal(support.checked,801)
  assert.equal(fit.frames.length,101)
  assert.deepEqual(Object.keys(fit.contacts).sort(),[
    'Brida intermedio 1 / Eje secundario','Brida intermedio 2 / Entrada corta',
    'Brida trasero 1 / Salida de atrás','Brida delantero 2 / Salida delantera'
  ].sort())
  assert.deepEqual(Object.fromEntries([...parts].map(([n,m])=>[n,m.userData.system])),support.components)
  const names=new Set([...parts.keys()].map(n=>n.replace(/ · \d+ D$/,'')))
  for(let i=0;i<10;i++){
    assert.equal(coupledParts(1+80*i).size,0)
    const active=coupledParts(33+80*i)
    for(const n of active)assert.ok(names.has(n),n)
    assert.equal(active.has('Ataque 11 · delantero'),i===7||i===8)
    assert.equal(active.has('Ataque 11 · trasero'),i!==0&&i!==9)
    assert.equal(active.has('Inversor'),i===6)
    assert.equal(active.has('Toma constante'),i!==0&&i!==4)
  }
  const rollingPairs=[]
  for(const [a,b] of report.pairs){
    const u=parts.get(a), w=parts.get(b)
    const p=u.userData, r=w.userData
    if(p.axis) {
      assert.equal(p.teeth,10)
      assert.equal(r.teeth,16)
      assert.equal(p.axle,r.shaft[0])
      continue
    }
    if(!p.teeth) continue
    near(u.parent.position.distanceTo(w.parent.position)*1000,p.pitchRadius+r.pitchRadius,.001)
    near(p.helix,-r.helix)
    near(p.pitchRadius/p.teeth,r.pitchRadius/r.teeth)
    rollingPairs.push([u.parent,w.parent,p.teeth,r.teeth])
  }
  assert.equal(rollingPairs.length,10)
  near(clip.duration,800/24)
  const mixer=new AnimationMixer(scene)
  mixer.clipAction(clip).setLoop(LoopOnce,1).play().clampWhenFinished=true
  const nodes=new Map()
  scene.traverse(o=>nodes.set(o.name,o))
  const node=n=>nodes.get('T59__'+n.replaceAll(' ','_'))
  const q=n=>node(n).quaternion
  const mm=n=>node(n).position.x*1000
  const shafts={motor:'Volante',primary:'Primario',counter:'Contraeje',output:'Secundario',idler:'Inversor',
    lay:'Eje compuesto',high:'Alta libre',low:'Baja libre',rear:'Salida posterior',front:'Salida anterior',
    carrierR:'Caja trasero',carrierF:'Caja delantero',satR:'Satélites trasero',oppositeR:'Satélite superior trasero',
    RL:'Semieje RL',RR:'Semieje RR',FL:'Semieje FL',FR:'Semieje FR',
    1:'Libre 1',2:'Libre 2',3:'Libre 3',5:'Libre 5',R:'Reversa libre'}
  const prev={},angle={}
  function face(name,limit) {
    const mesh=parts.get(name)
    if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox()
    return mesh.localToWorld(mesh.geometry.boundingBox[limit].clone()).x*1000
  }
  const gearRatio={'1':35/23*36/15,'2':35/23*32/25,'3':35/23*29/31,'4':1,'5':35/44,R:-35/23*41/18}
  for(let f=1;f<=801;f++){
    mixer.setTime((f-1)/24)
    const t=(f-1)%80
    const {gear,range,index,ratio}=reading(f)
    const v={}
    for(const [k,n] of Object.entries(shafts)){
      const p=q(n)
      const diff=prev[k] ? prev[k].invert().multiply(p) : p.clone()
      if(diff.w<0)diff.set(-diff.x,-diff.y,-diff.z,-diff.w)
      const c=['RL','RR','FL','FR','carrierR','carrierF'].includes(k) ? -diff.z :
        ['satR','oppositeR'].includes(k) ? diff.y : diff.x
      v[k]=2*Math.atan2(c,diff.w)
      angle[k]=(angle[k]||0)+v[k]
      prev[k]=p.clone()
      if((f-1)%4===0)near(angle[k],report.states[(f-1)/4].angles[k],.0002)
    }
    const pose=selectedGears(scene)
    if(t>=7&&t<=70)assert.deepEqual(pose,{gear,range})
    if(f===644)assert.deepEqual(pose,{gear:'N',range:'N'})
    if(f===566)assert.equal(pose.range,'…')
    const rotor=n=>nodes.get('G64__'+n.replaceAll(' ','_'))
    near(rotor('Apoyo fijo').quaternion.x,0)
    for(const [name,[ri,ro,inner,outer,count]] of Object.entries(support.bearings)){
      const a=angle[inner]||0,b=angle[outer]
      function match(n,value){
        const q=rotor(n).quaternion
        const delta=2*Math.atan2(q.x,q.w)-value
        near(Math.atan2(Math.sin(delta),Math.cos(delta)),0,.00065)
      }
      match('Portaagujas '+name,(ri*a+ro*b)/(ri+ro))
      for(const i of [1,count])match('Aguja '+name+' '+i,2*ri*ro*(b-a)/(ro*ro-ri*ri))
    }
    for(const [u,w,a,b] of rollingPairs){
      // La suma de los pasos de los dos dentados permanece constante, incluso
      // al cruzar el salto de signo de un cuaternión durante la exportación.
      const turns=n=>2*Math.atan2(n.quaternion.x,n.quaternion.w)
      const drift=turns(u)*a+turns(w)*b
      near(Math.atan2(Math.sin(drift),Math.cos(drift)),0,.002)
    }
    if (t>16 && t<=56) near(v.motor,v.primary)
    if (t<8 || t>68) near(v.primary,0)
    near(v.counter,-v.primary*23/35)
    near(v.idler,-v.counter*18/22)
    near(v.R,-v.idler*22/41)
    for(const k of ['1','2','3','5'])near(v[k],v.primary/gearRatio[k])
    near(v.output,gear==='N'?0:v.primary/gearRatio[gear])
    near(v.lay,-v.output*44/41)
    near(v.high,-v.lay*41/62)
    near(v.low,-v.lay*23/56)
    near(v.rear,range==='N'?0:range==='4L'?v.low:v.high)
    near(v.front,['4H','4L'].includes(range)?v.rear:0)
    near(v.carrierR,-v.rear*11/43)
    near(v.carrierF,-v.front*11/43)
    near((v.RL+v.RR)/2,v.carrierR)
    near((v.FL+v.FR)/2,v.carrierF)
    near(v.RL,v.carrierR*(index===3 ? .84 : 1))
    near(v.satR,-v.oppositeR)
    near(v.satR,-(v.RL-v.carrierR)*16/10)
    near(v.carrierR,ratio?-v.primary/ratio:0)
    const r=-mm('Collarín')/3.2
    near(mm('Disco flotante'),.65*r)
    near(mm('Plato móvil')-mm('Disco flotante'),.95*r)
    near(face('Forro del volante','min')-face('Superficie de fricción','max'),.65*r,.001)
    near(face('Plato de presión','min')-face('Forro del plato','max'),.95*r,.001)
    // Medir los límites axiales en las mallas de los dientes, sin inferir
    // contacto a partir del título del ensayo o del desplazamiento de la palanca.
    for(const [tag,keys] of Object.entries({'12':['2','1'],'34':['primary','3'],'5R':['R','5'],'H-L':['high','low'],'4x4':['front']})){
      const movable='Dientes del manguito '+tag
      const depth=keys.map(key=>{
        const collar='Dientes de acople '+tag+' '+key
        return Math.min(face(collar,'max'),face(movable,'max'))-Math.max(face(collar,'min'),face(movable,'min'))
      })
      assert.ok(depth.filter(d=>d>.001).length<=1)
      if(t>=16&&t<=56){
        const target=tag==='4x4'?(range==='2H'?null:'front'):
          tag==='H-L'?(range==='N'?null:range==='4L'?'low':'high'):gear==='4'?'primary':gear
        depth.forEach((d,i)=>{
          if(keys[i]===target) near(d,6.6,.001)
          else assert.ok(d< -1.39)
        })
      }
      if(f===644 && tag==='H-L')depth.forEach(d=>near(d,-1.4,.001))
    }
    const slots=['34','12','5R'].map((n,i)=>mm('Selección '+n)-[561,653,748][i])
    assert.ok(slots.filter(x=>Math.abs(x)>.01).length<=1)
    // Leer el mando físico del GLB, incluidas las transiciones. Ambas horquillas
    // de transferencia solo admiten el cambio de gama con 4x4 ya insertado.
    const [gate,low]=gatePositions(scene)
    const coupling=mm('Selección 4x4')-1093
    const reduction=mm('Selección H-L')-1195
    if (reduction> -7.999) near(coupling,-8,.001)
    if (coupling> -7.999) near(reduction,-8,.001)
    near(low[1],31.5-13.5*(reduction+coupling+8)/8,.002)
    if (low[0]>138.001 && low[0]<177.999) near(low[1],45,.002)
    const tags=['34','12','5R','4x4','H-L']
    for (const tag of tags) {
      near(mm('Varilla '+tag),mm('Selección '+tag),.001)
      const ball=node('Retención '+tag),spring=node('Muelle '+tag)
      const z=tags.indexOf(tag)<3?355:316
      const lift=ball.position.y*1000-z
      assert.ok(lift>=6.26 && lift<=7.52)
      near(spring.position.y*1000,ball.position.y*1000+3.46,.001)
      near(spring.position.y*1000+14*spring.scale.y,z+25.11,.001)
    }
    const y=n=>-node(n).position.z*1000
    near((y('Traba 12')+y('Traba 5R'))/2,y('Seguro central'),.001)
    near(gate[1],31.5-slots.reduce((a,b)=>a+b,0)*13.5/8,.002)
    for (let i=0;i<3;i++) if(Math.abs(slots[i])>.001)near(gate[0],[49,16,82][i],.001)
    near(mm('Pista giratoria'),mm('Collarín'),.001)
    const finger=parts.get('Dedo 1').quaternion
    const push=new Vector3(14.8,0,44+2/3).applyQuaternion(finger).x-14.8
    near(push,mm('Collarín'),.001)
    near(-.5*push,mm('Plato móvil'),.001)
    if (t>=8 && t<=69) {
      near(low[0],range==='2H'||range==='4H'?138:178,.002)
      const expected={1:[0,8,0],2:[0,-8,0],3:[8,0,0],4:[-8,0,0],5:[0,0,8],R:[0,0,-8],N:[0,0,0]}[gear]
      slots.forEach((x,i)=>near(x,expected[i],.001))
      near(mm('Selección H-L')-1195,range==='N'?0:range==='4L'?8:-8,.001)
      near(mm('Selección 4x4')-1093,range==='2H'?0:-8,.001)
    }
    for(const [label,axis] of [['intermedio','Secundario'],['delantero','Salida anterior'],['trasero','Salida posterior']]){
      const vec=(n,v)=>v.applyQuaternion(q(n))
      const z=vec('Tubo '+label,new Vector3(0,1,0))
      const y=vec(axis,new Vector3(0,0,-1))
      near(y.dot(z),0)
      for(const end of ['1','2']){
        const cross='Junta '+label+' '+end
        near(vec(cross,new Vector3(0,1,0)).distanceTo(z),0)
        near(vec(cross,new Vector3(0,0,-1)).distanceTo(y),0)
        near(q('Brida '+label+' '+end).angleTo(q(axis)),0,.001)
      }
    }
  }
})

test('el banco aislado deriva del vehículo R59 y conserva el montaje exterior R58',async()=>{
  async function record(dir,name){
    return JSON.parse(await readFile(new URL('../docs/'+dir+'/datos/'+name+'.json',import.meta.url),'utf8'))
  }
  const base=await record('travesano','vehiculo')
  const car=await record('ejes','vehiculo')
  const copy=await record('ejes','SJ413Q_1984_R59')
  const bench=await record('ejes','SJ413Q_1984_Transmision_R59')
  assert.equal(copy.input,base.sha256)
  assert.equal(report.input,copy.input)
  const current=await record('caja','SJ413Q_1984_Caja_R64')
  assert.equal(current.input,bench.sha256)
  assert.equal(current.meshes,Object.keys(support.components).length)
  assert.deepEqual(current.owner_photos,{})
  assert.equal(bench.input,copy.sha256)
  assert.equal(bench.scene,report.scene)
  assert.equal(bench.meshes,Object.keys(report.components).length)
  for(const field of ['sha256','scene','frame','view_layer']) assert.equal(copy[field],car[field])
  assert.equal(car.frame,31)
  assert.ok(car.view_layer.startsWith('57 '))
  assert.deepEqual(car.raw,base.raw)
  assert.deepEqual(copy.owner_photos,{})
  assert.deepEqual(bench.owner_photos,{})
})
