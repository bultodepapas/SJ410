// Los ejes de las cuatro piezas giratorias se exportan en coordenadas de Blender.
// El giro es un impulso de demostración independiente de la pisada muestreada.
import {Vector3} from 'three'

export function brakeRig(scene){
  const rotors=[]
  scene.traverse(o=>{
    if(!o.userData.spin68)return
    const [x,y,z]=o.userData.spin68
    rotors.push({o,axis:new Vector3(x,z,-y).normalize()})
  })
  const inner=scene.getObjectByName('P66__Pastilla_0')
  const outer=scene.getObjectByName('P66__Pastilla_1')
  const cylinder=scene.getObjectByName('P66__Empuje_0')
  let speed=0
  function read(){
    const gap=Math.max(0,.4994-1000*(inner.position.length()+outer.position.length()))
    return {gap,stroke:Math.abs(cylinder.position.x)*1000,contact:gap<.00001,spinning:speed>0}
  }
  function toggle(){
    speed=(speed || read().contact) ? 0 : 2.8
  }
  function tick(dt){
    if(!speed)return false
    const before=speed
    if(read().contact)speed=Math.max(0,speed-6*dt)
    for(const {o,axis} of rotors)o.rotateOnAxis(axis,dt*(before+speed)/2)
    return true
  }
  return {read,toggle,tick}
}
