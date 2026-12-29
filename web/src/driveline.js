import {Vector3} from 'three'

// Diez ensayos sucesivos de 80 intervalos. La posición y la rotación provienen del GLB.
export const trials = [
  ['N','2H'],['1','2H'],['2','2H'],['3','2H'],['4','2H'],['5','2H'],['R','2H'],
  ['2','4H'],['1','4L'],['1','N'],
]
const box = { N:0, 1:35/23*36/15, 2:35/23*32/25, 3:35/23*29/31, 4:1, 5:35/44, R:-35/23*41/18 }
export function trialAt(frame) {
  const index = Math.min(trials.length-1, Math.floor((frame-1)/80))
  const start = 1+index*80
  return {index,start,engaged:start+32}
}
export function reading(frame) {
  const {index,start} = trialAt(frame)
  const [gear,range] = trials[index]
  const t = frame-start
  const ratio = box[gear] * (range==='N' ? 0 : range==='4L' ? 41/44*56/23 : 62/44) * 43/11
  const state = index===7 && t>=71 ? 'Cruce de guía en 4H' :
    index===8 && t>0 && t<6 ? (t===3 ? 'Paso por neutro' : t<3 ? 'Sale de alta' : 'Entra en baja') :
    index===7 && t<6 ? 'Acople delantero' : index===9 && t<6 ? 'Sale de baja' :
    t<8 ? 'Embrague abierto' : t<16 ? 'Acoplando disco' :
    t>68 ? 'En reposo' : t>=60 ? 'Giro por inercia' : t>56 ? 'Desembragando' :
    range==='N' ? 'Transferencia libre' : gear==='N' ? 'Caja en neutro' :
    index===3 ? 'Curva · 84% / 116%' : gear==='R' ? 'Retroceso' :
    gear==='4' ? 'Directa · 1 a 1' : range==='2H' ? 'Tracción trasera' : 'Ambos ejes'
  return {index,gear,range,ratio,state,locked:t>=16 && t<=56}
}
// Las guías se leen de las rótulas del GLB incluso al arrastrar entre dos claves.
export function gatePositions(scene) {
  const shaft=new Vector3()
  function read(name,length,mid,dx) {
    const pivot=scene.getObjectByName('T59__Palanca_de_'+name)
    shaft.set(0,length,0).applyQuaternion(pivot.quaternion)
    return [mid-shaft.z*dx,31.5+shaft.x*13.5/8]
  }
  return [read('cambios',54,49,33/14),read('bajo',50,158,20/8)]
}
// Leer las cinco horquillas en la pose mostrada. El botón identifica el
// ensayo de destino y puede anticipar varios cuadros la posición efectiva.
export function selectedGears(scene) {
  const shift=(tag,center)=>scene.getObjectByName('T59__Selección_'+tag).position.x*1000-center
  let gear='N'
  for(const [tag,x,left,right] of [['12',653,'2','1'],['34',561,'4','3'],['5R',748,'R','5']]){
    const mm=shift(tag,x)
    if(Math.abs(mm)>.01)gear=Math.abs(mm)<7.99?'…':mm<0?left:right
  }
  const hl=shift('H-L',1195)
  const front=shift('4x4',1093)
  const range=Math.abs(hl)<.01?'N':hl>7.99?'4L':hl> -7.99?'…':
    front< -7.99?'4H':front>-.01?'2H':'…'
  return {gear,range}
}
export function transmissionPanel(jump,focus) {
  const el = id=>document.getElementById(id)
  const keys=trials.map(([gear,range],i)=>{
    const btn=document.createElement('button')
    btn.textContent=i<7 ? gear : i===9 ? 'N·T' : range
    btn.title=i===9 ? 'Primera con la transferencia en neutro' :
      i===0 ? 'Caja en neutro · 2H' : gear+' · '+range+(i===3?' · curva':'')
    btn.setAttribute('aria-label',btn.title)
    btn.onclick=()=>jump(trialAt(1+i*80).engaged)
    el('trials').append(btn)
    return btn
  })
  for(const btn of el('driveDetail').children) btn.onclick=()=>focus(btn.value)
  let last=''
  const dots=[el('gearDot'),el('rangeDot')]
  return (frame,scene)=>{
    gatePositions(scene).forEach(([x,y],i)=>{
      dots[i].setAttribute('cx',x.toFixed(2))
      dots[i].setAttribute('cy',y.toFixed(2))
    })
    const {index,ratio,state,locked}=reading(frame)
    const {gear,range}=selectedGears(scene)
    const key=[index,state,gear,range,locked].join('/')
    if (last===key) return
    last=key
    el('gearName').textContent=gear+' · '+range
    el('gearRatio').textContent=!locked ? 'Sin arrastre motor' : ratio ? 'Salida '+ratio.toFixed(2).replace('.',',')+' ∶ 1' : 'Sin arrastre'
    el('driveState').textContent=state
    keys.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===index)))
  }
}

// Con el disco acoplado, distinguir la ruta seleccionada de las ruedas que
// siguen girando libres. Los selectores del usuario conservan su propio material.
export function coupledParts(frame) {
  const {gear,range,locked}=reading(frame)
  const result=new Set()
  if (!locked) return result
  result.add('Cubo estriado').add('Eje primario')
  if (gear==='N') return result
  if (gear!=='4') {
    result.add('Entrada').add('Toma constante').add('Árbol intermedio')
    if (gear==='R') result.add('Reversa de contraeje').add('Inversor').add('Reversa de salida')
    else result.add('Conductora '+gear).add('Conducida '+gear)
  }
  function sleeve(tag,key){
    result.add('Manguito '+tag).add('Dientes del manguito '+tag)
      .add('Núcleo '+tag).add('Estriado '+tag).add('Collar '+tag+' '+key)
      .add('Dientes de acople '+tag+' '+key)
  }
  const tag=({1:'12',2:'12',3:'34',4:'34',5:'5R',R:'5R'})[gear]
  const input=gear==='4'?'primary':gear
  sleeve(tag,input)
  result.add('Cono '+tag+' '+input)
  result.add('Eje secundario').add('Árbol hueco intermedio').add('Entrada corta')
  result.add('Entrada de transferencia').add('Doble de alta')
  if (range==='N') return result
  const low=range==='4L'
  sleeve('H-L',low?'low':'high')
  if (low) result.add('Intermedio doble').add('Doble de baja').add('Baja').add('Alargador de baja').add('Cuello H-L low')
  else result.add('Alta').add('Alargador de alta').add('Cuello H-L high')
  function axle(label,prefix) {
    result.add('Árbol hueco '+label).add('Árbol de ataque '+label)
    result.add('Ataque 11 · '+label).add('Corona 43 · '+label)
    for(const side of ['L','R']) result.add('Palier '+prefix+side).add('Planetario '+prefix+side)
  }
  result.add('Salida de atrás')
  axle('trasero','R')
  if(range!=='2H') {
    sleeve('4x4','front')
    result.add('Salida delantera')
    axle('delantero','F')
  }
  return result
}

export function traceDrive(systems) {
  const eligible=new Set(trials.flatMap((_,i)=>[...coupledParts(i*80+33)]))
  const materials=[]
  for (const {meshes} of systems) for(const mesh of meshes) {
    const name=mesh.userData.part.replace(/ · \d+ D$/, '')
    if (!eligible.has(name)) continue
    const copy=mesh.material.clone()
    mesh.material=copy
    materials.push([name,copy])
  }
  let last
  return (frame,show)=>{
    const {index,locked}=reading(frame)
    const key=show && locked ? index : -1
    if (last===key) return
    last=key
    const on=show ? coupledParts(frame) : new Set()
    for(const [name,mat] of materials) {
      if(on.has(name))mat.emissive.setRGB(.02,.32,.53)
      else mat.emissive.setRGB(0,0,0)
    }
  }
}
