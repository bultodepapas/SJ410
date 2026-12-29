import {AnimationMixer,AnimationClip,LoopOnce,Group,Vector3} from 'three'
import {accessories,order,phase} from './cycle.js'
import {reading} from './driveline.js'
import {fitManualHubs,removeCentreCover} from './freewheel.js'
import motion from '../../docs/cadena/datos/motion.json' with {type:'json'}

export const corners=['FL','FR','RL','RR']
const names=['Delantera izquierda','Delantera derecha','Trasera izquierda','Trasera derecha']
const perCycle=4*Math.PI
function valueAt(series,x) {
  const i=Math.min(series.length-2,Math.floor(x))
  return series[i]+(series[i+1]-series[i])*(x-i)
}

export function stateAt(t) {
  const x=Math.round(t*800*1e8)/1e8
  const theta=valueAt(motion.motor,x)
  const angle=theta*720/perCycle%720
  const drive=reading(1+Math.floor(x))
  const turns=corners.map(id=>(motion.wheels[id][drive.index*80]-valueAt(motion.wheels[id],x))/(2*Math.PI))
  const hubs=x<=553?'Cubos libres':x<559?'Cerrando cubos':'Cubos cerrados'
  return {theta,angle,turns,hubs,...drive}
}

// Conservar la geometría y los materiales del original. Las copias no heredan
// los filtros, los desplazamientos de despiece ni el trazado de la caja.
function copy(root,exclude=()=>false) {
  const clone=root.clone(true)
  const remove=[]
  clone.traverse(o=>{
    o.visible=true
    if(!o.isMesh)return
    if(exclude(o.userData))remove.push(o)
    else {
      o.material=o.material.clone()
      if(o.material.emissive && o.name.startsWith('T59__'))o.material.emissive.setRGB(0,0,0)
    }
  })
  remove.forEach(o=>o.removeFromParent())
  return clone
}

export function addTyres(wheels,vehicle) {
  for(const [i,id] of corners.entries()){
    if(!wheels.getObjectByName('C61__Rueda_'+id))continue
    const {center,normal}=motion.mounts[id]
    const axis=new Vector3(normal[0],normal[2],-normal[1])
    if(normal[1]<0)axis.negate()
    const align=new Group()
    align.quaternion.setFromUnitVectors(axis.normalize(),new Vector3(0,0,-1))
    align.position.z=-center[1]
    const wheel=copy(vehicle.scene.getObjectByName(id.toLowerCase()))
    if(id.startsWith('F'))removeCentreCover(wheel,id)
    wheel.position.set(-center[0],-center[2],center[1])
    wheel.traverse(o=>{
      if(o.isMesh)Object.assign(o.userData,{system:'wheels61',label:'Ruedas y cubos',part:names[i],corner:id})
    })
    align.add(wheel)
    wheels.getObjectByName('C61__Rueda_'+id).add(align)
  }
}

export function powertrain(hubs,engine,transmission,vehicle,freewheel) {
  const scene=new Group()
  const motor=copy(engine.scene,p=>p.system==='fly53')
  const drive=copy(transmission.scene,p=>/^(Brida del cubo|Buje|Espárrago|Testigo) [FR][LR]( |$)/.test(p.part))
  const wheels=copy(hubs.scene,p=>p.corner?.startsWith('F') &&
    /^(Garras|Cierre de cubo|Acople interior|Muñón exterior|Respaldo)/.test(p.part))
  scene.add(motor,drive,wheels)
  addTyres(wheels,vehicle)
  const selector=fitManualHubs(wheels,freewheel,motion)
  const parts=new Map()
  motor.traverse(o=>{if(o.isMesh)parts.set(o.userData.part,o)})
  const mixer=new AnimationMixer(motor)
  const action=mixer.clipAction(engine.animations[0])
  action.setLoop(LoopOnce,1).play()
  action.clampWhenFinished=true
  action.paused=true
  const teeth=Array.from({length:89},(_,i)=>parts.get('Diente '+String(i+1).padStart(2,'0')))
  const poses=teeth.map(o=>[o.position.clone(),o.quaternion.clone()])
  for(const i of order)parts.get('Arco '+i).material.emissive.setRGB(.02,.35,3)
  let shifted=false
  function sync(t) {
    // Restaurar la pose anterior antes de que Three descarte claves repetidas.
    if(shifted)teeth.forEach((o,i)=>{
      o.position.copy(poses[i][0])
      o.quaternion.copy(poses[i][1])
    })
    selector(t)
    const state=stateAt(t)
    const cycles=state.theta/perCycle
    action.time=(cycles%1)*engine.animations[0].duration
    mixer.update(0)
    accessories(parts,cycles)
    // Cada ciclo desplaza 40 dientes de los 89. Mantener la identidad al cruzar 720°.
    const offset=Math.floor(cycles)*40%89
    shifted=offset!==0
    if(shifted){
      teeth.forEach((o,i)=>{
        poses[i][0].copy(o.position)
        poses[i][1].copy(o.quaternion)
      })
      teeth.forEach((o,i)=>{
        const [p,q]=poses[(i+offset)%89]
        o.position.copy(p)
        o.quaternion.copy(q)
      })
    }
    state.fired=order.find(i=>parts.get('Arco '+i).scale.x>.45)
    return state
  }
  const tracks=[...transmission.animations[0].tracks,...hubs.animations[0].tracks.filter(t=>!t.name.startsWith('C61__Cierre_de_cubo_F'))]
  return {scene,animations:[new AnimationClip('Cadena',800/24,tracks)],sync}
}

export function chainPanel(jump,focus) {
  const el=id=>document.getElementById(id)
  const keys=[...el('chainTests').children]
  const output=[...el('chainTurns').querySelectorAll('b')]
  const format=new Intl.NumberFormat('es-CO',{minimumFractionDigits:2,maximumFractionDigits:2})
  keys.forEach((b,i)=>b.onclick=()=>jump(i*400+160))
  for(const btn of el('chainDetail').children)btn.onclick=()=>focus(btn.value)
  el('runChain').onclick=()=>jump(Number(el('runChain').value)*400,true)
  return s=>{
    el('chainAngle').textContent=Math.floor(s.angle)+'° · '+(s.fired?'Chispa '+s.fired:phase(s.angle,1)+' 1')
    el('chainState').textContent=s.gear+' · '+s.range+' · '+s.state
    el('chainHubs').textContent=s.hubs+' · vueltas'
    keys.forEach((key,i)=>key.setAttribute('aria-pressed',String(s.index===i)))
    el('runChain').value=s.index
    s.turns.forEach((v,i)=>output[i].textContent=format.format(Math.abs(v)<.005?0:v))
  }
}
