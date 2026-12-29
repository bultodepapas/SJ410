// Cero en PMS de compresión del cilindro 1. Los cuatro botones señalan
// la chispa, diez grados antes de la expansión del cilindro correspondiente.
export const order = [1,3,4,2]
export const ignitionAngle = i => (order.indexOf(i)*180+710)%720
export function phase(degrees, i) {
  const a = (degrees+720-order.indexOf(i)*180)%720
  return ['Expansión','Escape','Admisión','Compresión'][Math.floor(a/180)]
}

export function cycleDisplay(groups) {
  const parts = new Map(groups.flatMap(g=>g.meshes.map(m=>[m.userData.part,m])))
  const buttons = [...document.querySelectorAll('#ignitions button')]
  for (const button of buttons) {
    if (!button.querySelector('small')) button.append(document.createElement('small'))
  }
  for (const i of order) {
    const arc = parts.get('Arco '+i)
    arc.material = arc.material.clone()
    arc.material.color.setRGB(.01,.08,.3)
    arc.material.emissive.setRGB(.005,.115,1)
    arc.material.emissiveIntensity = 3
  }
  const read = id => document.getElementById(id)
  function update(a) {
    const deg = Math.round(a)
    read('camAngle').textContent = Math.round(a/2)+'°'
    const selected = order.find(i=>parts.get('Arco '+i).scale.x>.45)
    const i = selected ?? order[Math.floor(deg/180)%4]
    read('cycleState').textContent = selected ? 'Chispa · '+i :
      deg===360 ? 'Calado · PMS 4' : deg%180===0 ? 'PMS · '+i : 'Expansión · '+i
    for (const button of buttons) {
      const k = Number(button.value)
      button.classList.toggle('firing',k===selected)
      button.classList.toggle('power',k===i)
      const stroke = phase(deg,k)
      const code = {Admisión:'Adm', Compresión:'Comp', Expansión:'Exp', Escape:'Esc'}[stroke]
      const label = button.querySelector('small')
      if (label.textContent !== code) label.textContent = code
      button.title = 'Cilindro '+k+' · '+phase(deg,k)+' · Chispa a '+ignitionAngle(k)+'°'
    }
  }
  return {parts,update}
}

// El cigüeñal vuelve a cero cada 720°. La bomba, el alternador y el tensor
// conservan su propio desfase en la repetición de la animación.
export function accessories(parts,t) {
  const theta = t*4*Math.PI
  for (const [n,ratio] of [['Alternador · Eje escalonado',61/29],['Polea de bomba',61/54],
                          ['Aro del tensor',-20*9.525/(2*Math.PI*24)]]) {
    parts.get(n).parent.rotation.set(theta*ratio,0,0)
  }
  const L = path.at(-1).end
  for (let j=0;j<2;j++) {
    const obj=parts.get('Testigo de correa '+(j+1))
    const s=((123+4*j+theta*61)%L+L)%L
    const edge=path.find(e=>e.end>s)
    const len=s-edge.start
    const a=edge.angle+(edge.r ? len/edge.r : 0)
    const r=edge.r+(835-L)/(2*Math.PI)+.2
    const d=edge.r ? 0 : len
    obj.position.set(-.068,(edge.z+r*Math.sin(a)+d*Math.cos(a))*.001,
      -(edge.y+r*Math.cos(a)-d*Math.sin(a))*.001)
    obj.rotation.set(a,0,0)
  }
}
function tangents() {
  const wheels=[[0,275,61],[205,333,29],[80,403,54]]
  const normals=wheels.map(([y,z,r],i)=>{
    const [Y,Z,R]=wheels[(i+1)%3]
    return Math.atan2(Z-z,Y-y)-Math.acos((r-R)/Math.hypot(Y-y,Z-z))
  })
  const sections=[]
  let start=0
  for (const [i,[y,z,r]] of wheels.entries()) {
    const [Y,Z]=wheels[(i+1)%3]
    const a=normals[(i+2)%3], b=normals[i]
    let end=start+r*((b-a+2*Math.PI)%(2*Math.PI))
    sections.push({y,z,start,end,r,angle:a})
    start=end
    end+=(Z-z)*Math.cos(b)-(Y-y)*Math.sin(b)
    sections.push({y:y+r*Math.cos(b),z:z+r*Math.sin(b),start,end,r:0,angle:b})
    start=end
  }
  return sections
}
const path=tangents()
