import {brakeRig} from './brakes.js'
// El clip de Blender contiene tres pisadas. Muestrear las pistas de cada
// mando en su propio tramo permite mantener dos o tres pedales a la vez.
export const ids=['c','b','g']
const byId=id=>document.getElementById(id)
export function pedalRig(scene,clip){
  const nodes=new Map()
  scene.traverse(o=>nodes.set(o.name,o))
  const tracks=clip.tracks.map(t=>{
    const [name,prop]=t.name.split('.')
    const obj=nodes.get(name)
    const channel=ids.indexOf(obj.userData.pedal66)
    if(channel===-1)throw Error('Falta asignar el mando de '+name)
    return {obj,prop,channel,sample:t.createInterpolant()}
  })
  function set(values){
    for(const {obj,prop,channel,sample} of tracks){
      const time=channel*4+2*Math.max(0,Math.min(1,values[channel]))
      obj[prop].fromArray(sample.evaluate(time))
    }
  }
  function read(){
    return {
      bearing:-1000*nodes.get('T59__Collarín').position.x,
      master:417-1000*nodes.get('P66__Émbolo_Primario').position.x,
      gas:10+nodes.get('P66__Primaria').rotation.x*180/Math.PI,
      second:1+nodes.get('P66__Secundaria').rotation.x*180/Math.PI,
      lights:nodes.get('P66__Luz_I').position.x>2.654,
      pedal:ids.map((id,i)=>nodes.get(['P66__Embrague','P66__Freno','P66__Acelerador'][i]).rotation.z)
    }
  }
  return {set,read}
}
const groups={
  cabin:['board66','foot66','pull66','stop66','cable66'],board:['board66'],cables:['board66','pull66','stop66','cable66','carb66','release56','clutch56'],
  clutch:['release56','clutch56'],brake:['stop66','board66'],gas:['carb66','cable66'],
  pads:['wheel66','front68'],rear:['wheel66','rear68'],caliper:['front68'],drum:['rear68'],
  lines:['stop66','board66','front68','rear68','pipes68'],lights:['lamp66'],all:null
}
export function pedalView(key,side="I"){
  const sign=side==='I'?1:-1
  const eyes={cabin:[1,.37,.29],board:[1,.18,.19],cables:[.62,.46,1],clutch:[.46,.24,1],brake:[.19,.28,1],
    gas:[.25,.82,1],pads:[.75,.48,-sign],rear:[.25,.24,sign],caliper:[.73,.46,sign],
    drum:[.42,.35,sign],lines:[.34,1,.57],lights:[1,.07,0],all:[1,.72,.8]}
  return {eye:eyes[key],cabin:key==='cabin',show:({system,part,side:wheelSide})=>{
    if(!groups[key])return true
    if(!groups[key].includes(system))return false
    if(key==='cabin')return ['board66','foot66'].includes(system)||/^(Tirante|Barrilete|Alma de embrague|Alma del acelerador|Bulón|Varilla de empuje|Pestaña de freno|Interruptor STOP|Vástago STOP)/.test(part)
    if(key==='brake')return system==='board66'?part.includes('Freno'):!['Cilindro maestro','Brida de bomba'].includes(part)
    if(key==='gas')return system==='carb66'?!/^(Venturi|Labio (primario|secundario))/.test(part):/^(Cable enrollado|Tramo tangente|Férula|Ajustador)/.test(part)
    if(key==='lines')return system!=='board66'||part.includes('Freno')
    if(wheelSide && wheelSide!==side)return false
    if(system==='front68' && key==='pads')return !/^(Cilindro de pinza|Culata|Banjo|Tapón|Purgador|Fuelle de pistón)/.test(part)
    if(system==='rear68' && key==='rear')return !/^(Tapa de tambor|Espárrago|Base de espárrago|Bombín|Guardapolvo)/.test(part)
    if(key==='pads')return /^(Brake disc|Front friction pad|Steel backing plate|Caliper piston)/.test(part)&&!part.endsWith('.002')&&!part.endsWith('.003')&&!/^(Brake disc|Caliper piston).*001$/.test(part)
    if(key==='rear')return /^(Curved lining|Wheel cylinder|Piston clevis|Apoyo de zapata)/.test(part)&&!/(\.00[23]|bore\.001|zapata [23])$/.test(part)
    return true
  }}
}
export function pedalPanel(pause,focus,invalidate,reduced){
  const fields=ids.map(id=>byId('pedal-'+id))
  const buttons=ids.map(id=>byId('press-'+id))
  const tabs=[...byId('pedalViews').children]
  const values=[0,0,0],targets=[0,0,0]
  const fmt=new Intl.NumberFormat('es-CO',{maximumFractionDigits:1})
  let rig,brakes,current,side='I'
  const detail=byId('brakeDetail')
  const spin=byId('brakeSpin')
  const changeSide=byId('brakeSide')
  const mm=new Intl.NumberFormat('es-CO',{minimumFractionDigits:2,maximumFractionDigits:2})
  function readBrakes(){
    if(detail.hidden)return
    const {contact,spinning,gap,stroke}=brakes.read()
    byId('brakeState').textContent=contact?(spinning?'Frenando':'Contacto'):(spinning?'Girando':'Libre')
    spin.disabled=contact&&!spinning
    spin.textContent=spinning?'Parar':'Girar'
    spin.setAttribute('aria-pressed',String(spinning))
    byId('brakeGap').textContent=current==='lines'?'Azul · delante / Naranja · atrás':
      ['rear','drum'].includes(current)?'Émbolo del bombín · '+mm.format(stroke)+' mm':
        'Luz total · '+mm.format(gap)+' mm'
  }
  spin.onclick=()=>{brakes.toggle();readBrakes()}
  changeSide.onclick=()=>{side=side==='I'?'D':'I';view(current)}
  function paint(){
    rig.set(values)
    readBrakes()
    const {bearing,master,gas,second,lights}=rig.read()
    byId('pedal-stop').setAttribute('data-lit',String(lights))
    byId('pedal-stop').textContent=lights?'STOP encendido':'STOP apagado'
    const labels=['Collarín '+fmt.format(Math.abs(bearing))+' mm','Bomba '+fmt.format(Math.abs(master))+' mm',
      'Mariposas '+Math.round(gas)+'° / '+Math.round(second)+'°']
    fields.forEach((field,i)=>{
      field.value=Math.round(100*values[i])
      byId('reading-'+ids[i]).textContent=labels[i]
      buttons[i].setAttribute('aria-pressed',String(values[i]>.001))
    })
    invalidate()
  }
  function manual(){
    pause()
    byId('motion').querySelector('output').value='Manual'
  }
  function tick(dt){
    if(brakes.tick(dt)){
      readBrakes()
      invalidate()
    }
    if(targets.every((t,i)=>t===values[i]))return
    const step=reduced.matches?1:dt*1.55
    targets.forEach((t,i)=>values[i]+=Math.sign(t-values[i])*Math.min(step,Math.abs(t-values[i])))
    paint()
  }
  fields.forEach((field,i)=>{
    field.oninput=()=>{
      manual()
      values[i]=targets[i]=field.valueAsNumber/100
      paint()
    }
    buttons[i].onclick=()=>{
      manual()
      targets[i]=targets[i]>0?0:1
      tick(0)
    }
  })
  byId('releasePedals').onclick=()=>{manual();targets.fill(0);tick(0)}
  function view(name){
    for(const b of tabs)b.setAttribute('aria-pressed',String(b.value===name))
    current=name
    detail.hidden=!['lines','caliper','drum','pads','rear'].includes(name)
    byId('pedalBench').dataset.brakes=String(!detail.hidden)
    changeSide.hidden=name==='lines'
    changeSide.textContent=side==='I'?'Izquierda':'Derecha'
    readBrakes()
    focus(pedalView(name,side))
  }
  for(const b of tabs)b.onclick=()=>view(b.value)
  return {
    tick,
    open(active,initial='board'){
      brakes=brakeRig(active.scene)
      side='I'
      rig=active.pedals??=pedalRig(active.scene,active.animations[0])
      view(initial)
    },
    frame(t){
      ids.forEach((_,i)=>values[i]=targets[i]=Math.max(0,1-Math.abs(6*t-2*i-1)))
      paint()
    }
  }
}
