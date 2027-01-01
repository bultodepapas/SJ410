import { BufferAttribute, MeshDepthMaterial, RGBADepthPacking, Vector3, Vector4 } from 'three'
import { radius, tire, wheelbase } from './trail-motion.js'

const clamp = n => Math.max(0, Math.min(1,n))
const corners = ['fl','fr','rl','rr']
const rolling = new Set([...corners,'axles'])
const exterior = new Set(['body','roof','rack','front','hood','tail','left','right','cabin'])
const flexible = new Set(['axles','drive','brakes','steer'])

// Peso 0 en el bastidor y 1 en el puente. Anclajes medidos en los dos GLB,
// en metros. Los lotes combinan miles de tramos, incluso láminas y tornillería.
export function linkage(id, label, coils) {
  if (id === 'brakes') return (x,y,z,d) => clamp((.28-d)/.17)*clamp((.26-y)/.12)
  if (id === 'steer') return (x,y) => clamp((.17-y)/.12)
  if (id === 'drive') return (x,y,z) => y < .115 && z < -.05 ?
    Math.max(clamp((1.075-x)/.85),clamp((x-1.36)/.445)) : 0
  // Placas D86 y apoyos de los cuatro resortes a la altura de reposo.
  if (coils && label.startsWith('D86 | ')) {
    if (/^D86 [|] (E[0-9]|R[0-9]|PH )/.test(label)) return () => 1
    if (/^D86 [|] (F[0-9]|T[0-9]|L[0-9])/.test(label)) return () => 0
    if (label.endsWith('/ Resorte unico')) return (x,y) =>
      x < 1 ? clamp((.362-y)/.250) : clamp((.344-y)/.251)
    if (/Aro de altura|Amortiguador cuerpo|inferior$| eje( |$)/.test(label)) return () => 1
    if (/Tope |Amortiguador (vastago|cubierta)|superior$| chasis( |$)/.test(label)) return () => 0
    if (/Panhard/.test(label)) return (x,y,z) => x<1 ? clamp((.290-z)/.556) : clamp((z+.391)/.754)
    if (/Inferior|Superior/.test(label)) return (x,y,z,d) => clamp(1-(d-.04)/(x < 1 ? .59 : .63))
  }
  if (label.startsWith('D80 | ')) return () => 0
  if (/Jounce|Bump stop|R60 |shackle|fixed (eye|bush)|isolator cup|top stem|damper rod|piston (valve|band)|rod (abutment|shoulder)|Vástago/.test(label)) return () => 0
  if (/Resorte helicoidal/.test(label)) return (x,y) => x<1 ? clamp((.418-y)/.318) : clamp((.404-y)/.351)
  if (/Leaf 0|Pressed clamp/.test(label)) return (x,y,z,d) => {
    const t = clamp(d/(x < 1 ? .46 : .51))
    return 1-t*t*(1.5-.5*t)
  }
  if (/Panhard/.test(label)) return (x,y,z) => x<1 ? clamp((.29-z)/.56) : clamp((z+.39)/.75)
  if (/Inferior|Superior/.test(label) && label.startsWith('U ·')) return (x,y,z,d) => clamp(1-(d-.04)/(x < 1 ? .59 : .63))
  if (/Cuerpo bitubo|Pressure barrel|foot plug|seal retainer|dust wiper/.test(label)) return () => 1
  if (/Rubber bellows|Fuelle/.test(label)) return (x,y) => clamp(((coils ? .4 : x < 1 ? .28 : .21)-y)/(coils ? .15 : .12))
  if (/Tubo de guía/.test(label)) return () => 1
  if (/^S75 /.test(label)) return (x,y) => y<.07 ? 1 : 0
  if (/^U · [DT][ID] /.test(label)) return (x,y) => clamp((.40-y)/.29)
  return (x,y,z,d) => clamp((.24-y)/.12)*clamp((.42-d)/.18)
}

function weights(batch) {
  const {mesh,spans} = batch, geo = mesh.geometry, p = geo.attributes.position
  const data = new Int8Array(p.count)
  let root = mesh.parent
  while (!root.userData.id) root = root.parent
  for (const {piece,start,count} of spans) {
    const weight = linkage(root.userData.id, piece?.label || '',root.userData.revision==='D86')
    for (let j=start; j<start+count; j++) {
      const i = geo.index.getX(j)
      const x = p.getX(i)*.0001, front = x < wheelbase/2
      const w = weight(x,p.getY(i)*.0001,p.getZ(i)*.0001,Math.abs(x-(front?0:wheelbase)))
      data[i] = Math.round((front?127:-127)*w)
    }
  }
  geo.setAttribute('trailMount',new BufferAttribute(data,1,true))
}

// Un par de desplazamientos y un giro por eje. Deformar también en el pase de
// profundidad para que las sombras sigan a los resortes. No se reescribe el GLB.
function movingMaterial(material, motion) {
  const compile = material.onBeforeCompile
  const key = material.customProgramCacheKey()
  material.customProgramCacheKey = () => key+'/trail'
  material.onBeforeCompile = function(shader,renderer) {
    compile.call(this,shader,renderer)
    shader.uniforms.trailMotion = motion
    shader.vertexShader = 'attribute float trailMount; uniform vec4 trailMotion;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>', `#include <begin_vertex>
      vec2 axle = trailMount > 0. ? trailMotion.xy : trailMotion.zw;
      float angle = axle.y * abs(trailMount);
      transformed.yz = mat2(cos(angle),-sin(angle),sin(angle),cos(angle)) * transformed.yz;
      transformed.y += axle.x * 10000. * abs(trailMount);`)
  }
  return material
}

export function trailRig(vehicle) {
  const motion = {value:new Vector4()}
  const depth = movingMaterial(new MeshDepthMaterial({depthPacking:RGBADepthPacking}),motion)
  const materials = new Map(), bindings = new Map()
  const scene = vehicle.scene
  const wheels = corners.map(id=>scene.children.find(g=>g.userData.id===id))
  function variant(source) {
    if (!materials.has(source)) {
      const copy = source.clone()
      copy.onBeforeCompile = source.onBeforeCompile
      copy.customProgramCacheKey = source.customProgramCacheKey.bind(source)
      materials.set(source,movingMaterial(copy,motion))
    }
    return materials.get(source)
  }
  function bind() {
    for (const batch of vehicle.index.batches.values()) {
      const {mesh} = batch
      if (bindings.has(mesh)) continue
      let root = mesh.parent
      while (!root.userData.id) root = root.parent
      if (!flexible.has(root.userData.id)) continue
      if (!mesh.geometry.hasAttribute('trailMount')) weights(batch)
      const material = variant(batch.material)
      bindings.set(mesh,{material,group:[material],depth:mesh.customDepthMaterial})
    }
  }
  const pivot = new Vector3()
  function pose(s,{front,rear,roll,travel}) {
    scene.rotation.set(-Math.atan(roll),0,Math.atan((rear-front)/wheelbase),'ZXY')
    scene.position.y = front
    const tiltF = Math.atan((travel[0]-travel[1])/1.22)
    const tiltR = Math.atan((travel[2]-travel[3])/1.22)
    motion.value.set((travel[0]+travel[1])/2,tiltF,(travel[2]+travel[3])/2,tiltR)
    wheels.forEach((wheel,i)=>{
      const x = i<2?0:wheelbase, z = i%2 ? -.61 : .61
      const steer = (i<2 ? -1 : 1)*Math.atan(wheelbase/(2*(radius+z)))
      const spin = s*Math.hypot(radius+z,wheelbase/2)/(radius*tire)
      wheel.rotation.set(-(i<2?tiltF:tiltR),steer,spin,'XYZ')
      pivot.set(x,0,z)
      wheel.position.copy(pivot).applyQuaternion(wheel.quaternion).negate().add(pivot)
      wheel.position.y += travel[i]
    })
  }
  function draw(mask,render) {
    const hidden = []
    for (const group of scene.children) {
      const id = group.userData.id
      if (group.visible && ((mask==='frame' && id==='frame') || (mask==='bare' && exterior.has(id)) ||
          (mask==='gear' && !rolling.has(id)))) {
        hidden.push(group)
        group.visible = false
      }
    }
    for (const [mesh,entry] of bindings) {
      entry.previous = mesh.material
      mesh.material = Array.isArray(entry.previous) ? entry.group : entry.material
      mesh.customDepthMaterial = depth
    }
    try { render() } finally {
      for (const group of hidden) group.visible = true
      for (const [mesh,entry] of bindings) {
        mesh.material = entry.previous
        mesh.customDepthMaterial = entry.depth
      }
    }
  }
  function reset() {
    for (const o of [scene,...wheels]) {
      o.position.set(0,0,0)
      o.rotation.set(0,0,0)
    }
    scene.updateMatrixWorld(true)
    for (const material of materials.values()) material.dispose()
    depth.dispose()
  }
  return {bind,pose,draw,reset}
}
