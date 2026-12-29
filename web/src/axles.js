// El eje transversal de Blender (+Y) llega a glTF como -Z.
// Medimos el avance positivo entre claves contiguas, incluso si cambia el signo de q.
export function axleSpeeds(clip,bridge) {
  const label=bridge==='F'?'delantero':'trasero'
  const sample=['Semieje_'+bridge+'L','Caja_'+label,'Semieje_'+bridge+'R'].map(name=>
    clip.tracks.find(track=>track.name==='E59__'+name+'.quaternion').createInterpolant())
  return frame=>sample.map(interpolant=>{
    if(frame===1 || (frame-1)%80===0)return 0
    const [,,z,w]=interpolant.evaluate((frame-2)/24)
    const [,,b,a]=interpolant.evaluate((frame-1)/24)
    const delta=2*Math.atan2(w*b-z*a,w*a+z*b)
    return Math.atan2(Math.sin(delta),Math.cos(delta))*24*60/(2*Math.PI)
  })
}

export function axleView(bridge,detail) {
  const inside=['side','cross','satellite']
  const filters={
    side:p=>inside.includes(p.family),
    cross:p=>['cross','satellite'].includes(p.family) && !p.part.startsWith('Arandela del planetario'),
    final:p=>inside.includes(p.family)||p.family==='final',
    spline:p=>p.shaft===bridge+'R' && (p.family==='side'||p.part.startsWith('Estriado de salida')),
    bearing:p=>p.family==='bearing' && p.part.includes('Caja '+bridge+'R') && !p.part.startsWith('Pista exterior'),
    all:()=>true
  }
  const eye={side:[.54,.28,-.14],cross:[.37,.39,-.6],final:[bridge==='F'?.7:-.7,.46,.32],
    spline:[.42,.22,-.35],bearing:[-.48,.17,-.36],all:[.92,.65,.15]}
  return {eye:eye[detail],withdraw:detail==='spline',show:p=>p.axle===bridge && filters[detail](p)}
}

export function axlePanel(jump,focus) {
  const el=id=>document.getElementById(id)
  const buttons=id=>[...el(id).children]
  const press=(btn,active)=>btn.setAttribute('aria-pressed',String(active))
  const fields=el('rpm').querySelectorAll('b')
  const format=new Intl.NumberFormat('es-CO',{maximumFractionDigits:1})
  let bridge,detail,index,clip,read
  let tip,position,target
  const play=el('axlePlay')
  function caption(){
    play.textContent=tip ? (target?'Acoplar ':'Separar ')+tip.userData.splines+' estrías' : 'Repetir ensayo'
  }
  function reset(){
    if(tip)tip.position.z=0
    tip=null
    buttons('axleDetail').forEach(b=>press(b,false))
    caption()
  }
  function updateView(){
    reset()
    read=axleSpeeds(clip,bridge)
    buttons('bridge').forEach(b=>press(b,b.value===bridge))
    buttons('axleDetail').forEach(b=>press(b,b.value===detail))
    tip=focus(axleView(bridge,detail))
    position=target=1
    caption()
  }
  buttons('bridge').forEach(b=>b.onclick=()=>{bridge=b.value;updateView()})
  buttons('axleDetail').forEach(b=>b.onclick=()=>{detail=b.value;updateView()})
  buttons('axleTrials').forEach((b,i)=>b.onclick=()=>jump(80*i+40,false))
  play.onclick=()=>{
    if(!tip)return jump(index*80,true)
    target=1-target
    caption()
  }
  return {
    reset,
    tick(dt,reduced){
      if(!tip||position===target)return false
      const step=reduced?1:dt/.85
      position+=Math.sign(target-position)*Math.min(step,Math.abs(target-position))
      tip.position.z=-.036*position*position*(3-2*position)
      return true
    },
    open(animation){
      bridge='R'
      detail='side'
      clip=animation
      updateView()
    },
    frame(frame){
      const trial=Math.min(5,Math.floor((frame-1)/80))
      if(index!==trial){
        index=trial
        buttons('axleTrials').forEach((b,i)=>press(b,i===trial))
      }
      read(frame).forEach((rpm,i)=>fields[i].textContent=format.format(Math.abs(rpm)<.05?0:rpm))
    }
  }
}
