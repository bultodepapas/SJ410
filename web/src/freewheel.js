import {AnimationMixer,AnimationClip,Group,LoopOnce} from 'three'
import trace from './pieces.json' with {type:'json'}

// El tapacubo de exposición comparte materiales con los radios. Retirar solo
// los triángulos identificados, en copias del banco, sin tocar el vehículo.
export function removeCentreCover(wheel,tag) {
  const meshes=[]
  wheel.traverse(o=>{if(o.isMesh)meshes.push(o)})
  const runs=trace.branches[tag.toLowerCase()]
  if(runs.length!==meshes.length)throw new Error('Traza de rin incompatible')
  meshes.forEach((mesh,i)=>{
    const ids=runs[i]
    const index=mesh.geometry.index
    const keep=[]
    let start=0
    for(let k=0;k<ids.length;k+=2){
      const end=start+3*ids[k+1]
      const name=trace.objects[ids[k]]
      if(!/Fluted centre cover|Badge bezel|Enamel centre|Raised S emblem/.test(name))
        for(let j=start;j<end;j++)keep.push(index.getX(j))
      start=end
    }
    if(start!==index.count)throw new Error('Índice de rueda incompatible')
    if(!keep.length)mesh.removeFromParent()
    else if(keep.length<index.count){
      mesh.geometry=mesh.geometry.clone()
      mesh.geometry.clearGroups()
      mesh.geometry.setIndex(keep)
    }
  })
}

// En el ensayo completo conservar el ángulo acumulado en 2H. Los dos
// grupos del cubo se sujetan por separado a la rueda y a la punta de palier.
export function fitManualHubs(wheels,asset,motion) {
  for(const id of ['FL','FR']){
    const wheel=wheels.getObjectByName('C61__Rueda_'+id)
    const shaft=wheels.getObjectByName('C61__Punta_'+id)
    const offset=new Group()
    offset.rotation.z=-motion.wheels[id][560]
    shaft.add(offset)
    wheel.add(asset.scene.getObjectByName('F62__Base_'+id).clone(true))
    offset.add(asset.scene.getObjectByName('F62__Núcleo_'+id).clone(true))
  }
  const tracks=asset.animations[0].tracks.filter(t=>t.name.startsWith('F62__')&&!t.name.startsWith('F62__Palier_'))
  const mixer=new AnimationMixer(wheels)
  const action=mixer.clipAction(new AnimationClip('Mandos',16,tracks))
  action.setLoop(LoopOnce,1).play()
  action.paused=true
  return t=>{
    action.time=3+2*Math.min(1,Math.max(0,(t*800-553)/6))
    mixer.update(0)
  }
}

export const scopes={
  dial:['hubBody','hubCam','hubSpring','hubRing','hubAxle'],
  open:['hubCam','hubSpring','hubRing','hubAxle'],
  clutch:['hubRing','hubAxle'],
  cam:['hubCam','hubSpring'],
  wheel:['wheels61','hubBody','hubCam','hubSpring','hubRing','hubAxle'],
  all:null
}
export function freewheelView(side,key){
  const groups=scopes[key]
  const sign=side==='FL'?1:-1
  const eyes={dial:[.19,.13,sign],open:[1,.34,-.35*sign],clutch:[1,.35,-.52*sign],
    cam:[1,.32,-.3*sign],wheel:[.36,.25,sign],all:[1,.68,.29*sign]}
  return {
    eye:eyes[key],
    show:p=>!groups||p.corner===side&&groups.includes(p.system)
  }
}

export function hubPanel(run,focus){
  const el=id=>document.getElementById(id)
  const buttons=id=>[...el(id).children]
  const pressed=(btn,yes)=>btn.setAttribute('aria-pressed',String(yes))
  let side='FL',detail='dial',step=0
  function frame(){
    for(const b of buttons('hubSide'))pressed(b,b.value===side)
    for(const b of buttons('hubDetail'))pressed(b,b.value===detail)
    focus(freewheelView(side,detail))
  }
  for(const b of buttons('hubSide'))b.onclick=()=>{side=b.value;frame()}
  for(const b of buttons('hubDetail'))b.onclick=()=>{detail=b.value;frame()}
  // Saltos entre vueltas completas equivalentes. Al invertir durante el
  // recorrido reflejar el tiempo para que la perilla conserve su posición.
  function afterStop(command){
    const end=[90,240,330,480].find(n=>step>n-90&&step<n)
    if(end)run(step,end,command)
    else command()
  }
  el('hubLock').onclick=()=>afterStop(()=>{
    if(step>=150&&step<=330)return run(step,step)
    run(step>330&&step<390?480-step:step>=90&&step<150?step:90,150)
  })
  el('hubFree').onclick=()=>afterStop(()=>{
    if(step<=90||step>=390)return run(step,step)
    run(step>90&&step<150?480-step:step>330&&step<390?step:330,390)
  })
  el('hubRoll').onclick=()=>afterStop(()=>step>=150&&step<=330?run(150,240):run(0,90))
  el('hubDrive').onclick=()=>afterStop(()=>run(240,330))
  const mm=new Intl.NumberFormat('es-CO',{maximumFractionDigits:1})
  return {
    open(id){side=id;detail='dial';frame()},
    update(t,scene){
      step=Math.round(t*480*1e8)/1e8
      const travel=-1000*scene.getObjectByName('F62__Manga_FL').position.y
      const free=step<=90||step>=390,locked=step>=150&&step<=330
      const driving=step>240&&step<=330
      pressed(el('hubFree'),free)
      pressed(el('hubLock'),locked)
      el('hubDrive').disabled=!locked
      el('hubRoll').disabled=!locked&&!free
      el('hubStatus').textContent=free?'2H · Semieje libre':!locked?
        (step<150?'Cerrando ambos cubos':'Liberando ambos cubos'):
        driving?'4H · Eje → rueda':'2H · Rueda → eje'
      el('hubStroke').textContent='Ambos cubos · '+mm.format(Math.abs(travel))+' / 12 mm'
    }
  }
}
