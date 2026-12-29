import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { AnimationMixer, LoopOnce, Quaternion, Triangle, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { internalSystems } from '../web/src/internals.js'
import { accessories, ignitionAngle, phase, order } from '../web/src/cycle.js'
import cycle from '../docs/sincronia/datos/ciclo.json' with {type:'json'}
import base from '../docs/accesorios/datos/vehiculo.json' with {type:'json'}
import car from '../docs/sincronia/datos/vehiculo.json' with {type:'json'}
import bench from '../docs/sincronia/datos/SJ413Q_1984_Motor_R53.json' with {type:'json'}

function close(value,target,tolerance=.001) {
  assert.ok(Math.abs(value-target)<tolerance, value+' ≠ '+target)
}
test('R53 conserva el vehículo y separa los movimientos de distribución y encendido',()=>{
  assert.deepEqual(car.raw,base.raw)
  assert.equal(cycle.input,base.sha256)
  assert.equal(bench.input,car.sha256)
  assert.equal(cycle.geometry.pitch*89,cycle.geometry.length)
  assert.equal(cycle.samples.length,73)
  assert.deepEqual(order.map(ignitionAngle),[710,170,350,530])
  assert.deepEqual(order.map(i=>phase(0,i)),['Expansión','Compresión','Admisión','Escape'])
  for (const [k,s] of cycle.samples.entries()) {
    assert.equal(s.angle,k*10)
    close(s.cam,s.angle/2)
    close(s.rotor,-s.cam)
    const firing = order.filter(i=>ignitionAngle(i)===s.angle)
    assert.deepEqual(s.spark,firing)
    for (const i of firing) {
      const pair = (i-1)*2
      assert.deepEqual(s.valves.slice(pair,pair+2),[0,0])
      assert.equal(phase(s.angle,i),'Compresión')
    }
  }
  for (const pair of Object.keys(cycle.contacts)) {
    assert.doesNotMatch(pair,/Main bearing|Cable de alta .* \/ Cable de alta|Piñón conduc.* \/ Piñón conduc|Válvula de .* \/ Piston|Piston .* \/ Válvula de|Polea de levas · 40|Piñón del cigüeñal · 20/)
  }
})

test('las 361 poses del GLB mantienen las bielas, levas, chispa y relaciones de las poleas',async t=>{
  const bytes=await readFile(new URL('../web/public/model/engine.glb',import.meta.url))
  const {scene,animations:[clip]}=await new GLTFLoader().parseAsync(
    bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'')
  const systems=internalSystems(scene)
  assert.equal(systems.length,8)
  const parts=new Map(systems.flatMap(g=>g.meshes.map(m=>[m.userData.part,m])))
  assert.equal(parts.size,494)
  assert.deepEqual(Object.fromEntries([...parts].map(([n,m])=>[n,m.userData.system])),cycle.components)
  assert.equal(clip.duration,12)
  const mixer=new AnimationMixer(scene)
  const action=mixer.clipAction(clip).setLoop(LoopOnce,1).play()
  action.clampWhenFinished=true
  const x=new Vector3(1,0,0),y=new Vector3(0,1,0)
  const point=n=>parts.get(n).getWorldPosition(new Vector3()).multiplyScalar(1000)
  function center(n) {
    const mesh=parts.get(n)
    return mesh.localToWorld(mesh.geometry.boundingBox.getCenter(new Vector3())).multiplyScalar(1000)
  }
  // Distancia real a la superficie triangulada de la leva, en el plano medio del patín.
  const tri=new Triangle(), nearest=new Vector3()
  function surfaceDistance(mesh,worldPoint) {
    const c=mesh.worldToLocal(worldPoint.clone())
    const {index,attributes}=mesh.geometry
    let min=Infinity
    for (let k=0;k<index.count;k+=3) {
      tri.setFromAttributeAndIndices(attributes.position,index.getX(k),index.getX(k+1),index.getX(k+2))
      tri.closestPointToPoint(c,nearest)
      min=Math.min(min,c.distanceToSquared(nearest))
    }
    return Math.sqrt(min)*1000
  }
  function clearance(suffix) {
    const point=center('Patín de '+suffix).multiplyScalar(.001)
    return surfaceDistance(parts.get('Leva de '+suffix),point)-7
  }
  let low=Infinity,high=-Infinity
  const axes=[['Piñón del cigüeñal · 20 dientes',1],['Polea de levas · 40 dientes',.5],
    ['Piñón conducido',-.5,y],['Aro del tensor',-20*9.525/(2*Math.PI*24)],
    ['Polea de bomba',61/54],['Alternador · Eje escalonado',61/29]]
  const tooth=n=>'Diente '+String(n).padStart(2,'0')
  const start=Array.from({length:89},(_,i)=>point(tooth(i+1)))
  for (let a=0;a<=720;a+=2) {
    mixer.setTime(a/60)
    const rad=a*Math.PI/180
    if (a%360===0) {
      const lower=center('Punto móvil · Piñón del cigüeñal')
      const upper=center('Punto móvil · Polea de levas')
      close(lower.z,center('Índice fijo · Piñón del cigüeñal').z)
      close(upper.z,center('Índice fijo · Polea de levas').z)
      close(lower.y,299)
      close(upper.y,a===360?599:497)
    }
    if(a===710 || a===720){
      const mark=center('Referencia de volante '+(720-a)+'°')
      close(mark.z,center('Índice fijo del volante').z)
      close(mark.y,381)
    }
    for(const [n,ratio,v=x] of axes) {
      const expected=new Quaternion().setFromAxisAngle(v,rad*ratio)
      close(parts.get(n).parent.quaternion.angleTo(expected),0)
    }
    for(const i of order) {
      const p=point('Piston '+i),r=point('Biela '+i)
      close(p.distanceTo(r),109)
      close(center('Crank throw'+(i===1?'':'.00'+(i-1))).distanceTo(r),0)
      for(const kind of ['escape','admisión']) {
        const gap=clearance(kind+' '+i)
        low=Math.min(low,gap)
        high=Math.max(high,gap)
      }
      close(r.distanceTo(new Vector3(58+(i-1)*86,275,0)),38.5)
      const upper=new Vector3(0,109,0).applyQuaternion(parts.get('Biela '+i).parent.quaternion)
      close(upper.add(r).distanceTo(p),0)
      if (a===ignitionAngle(i)) {
        const radial=n=>center(n).sub(new Vector3(404,0,-32)).setY(0).normalize()
        close(radial('Lámina del rotor').angleTo(radial('Contacto de tapa '+i)),0)
        assert.ok(p.y>421 && p.y<422.5)
        const arc=parts.get('Arco '+i)
        const tip=arc.localToWorld(new Vector3(0,-.00075,0))
        const base=arc.localToWorld(new Vector3())
        const ground=parts.get('Patilla de masa '+i)
        close(surfaceDistance(parts.get('Electrodo central '+i),base),0)
        close(surfaceDistance(ground,base),.75)
        close(surfaceDistance(ground,tip),0)
      }
      const fire=(a-ignitionAngle(i)+720)%720<4
      for (const prefix of ['Arco ','Pulso ','Paso de rotor '])
        assert.equal(parts.get(prefix+i).scale.x>.5,fire)
      if (a%10===0) {
        const pose=cycle.samples[a/10]
        close(p.y,pose.pins[i-1])
        for(const [j,kind] of ['escape','admisión'].entries()){
          const lift=parts.get('Válvula de '+kind+' '+i).parent.parent.position.length()*1000
          close(lift,pose.valves[(i-1)*2+j])
        }
      }
    }
    if(a%18===0)for(let j=0;j<89;j++)
      close(point(tooth(j+1)).distanceTo(start[(j+a/18)%89]),0)
    const mark=point('Testigo de correa 1')
    accessories(parts,a/720)
    close(point('Testigo de correa 1').distanceTo(mark),0)
  }
  t.diagnostic('Error radial patín-leva en mm, de '+low.toFixed(6)+' a '+high.toFixed(6))
  assert.ok(low>-.01 && high<.01)
  const atEnd=point('Testigo de correa 1')
  accessories(parts,1+1e-8)
  close(point('Testigo de correa 1').distanceTo(atEnd),0)
})
