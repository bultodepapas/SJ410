import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { indexVehicle } from '../web/src/pieces.js'
import { mountSuspension } from '../web/src/suspension.js'
import { contact, profile, length, roadAt, sample, wheelbase } from '../web/src/trail-motion.js'
import { linkage, trailRig } from '../web/src/trail-rig.js'

test('la pista y los dos montajes cierran la vuelta sin saltos',()=>{
  for (const coils of [false,true]) {
    assert.deepEqual(sample(0,coils),sample(length,coils))
    for (const z of [-.61,.61]) assert.ok(Math.abs(profile(-.001,z)-profile(.001,z))<.001)
    let max = 0
    for (let i=0;i<840;i++) {
      const s = i/10
      const pose = sample(s,coils)
      max = Math.max(max,...pose.travel.map(Math.abs))
      const ground = []
      roadAt(s/length,ground)
      assert.ok(Math.abs(contact(s,0,.605)-ground[0]) < 1e-8)
      assert.ok(Math.abs(contact(s,wheelbase,-.61)-ground[3]) < 1e-8)
      // La rueda sigue al eje. La deformación del neumático y la descarga
      // separan su desplazamiento de la excitación de la pista.
      assert.ok(pose.wheels.every((y,k)=>Math.abs(ground[k]-y)<.065))
    }
    assert.ok(max>.07 && max<.21)
  }
})
test('las ruedas pisan el mismo terreno y la masa suspendida responde distinto',()=>{
  const stock = sample(25,false), modified = sample(25,true)
  assert.notDeepEqual(stock.wheels,modified.wheels)
  assert.ok(stock.travel[0]*stock.travel[1]<0)
  assert.ok(stock.travel[2]*stock.travel[0]<0)
  assert.ok(Math.abs(sample(65,false).front-sample(65,true).front)>.005)
  const leaf = linkage('axles','Leaf 01  /  50 mm',false)
  assert.equal(leaf(0,0,0,0),1)
  assert.equal(leaf(.465,0,0,.465),0)
  const spring = linkage('axles','U · DI / Resorte helicoidal',true)
  assert.equal(spring(0,.418),0)
  assert.ok(spring(0,.1)>.999)
})

test('el ensayo de los dos GLB preserva ocultaciones, aperturas y posiciones de reposo',async()=>{
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const load = async name=>loader.parseAsync(Uint8Array.from(await readFile('web/public/model/'+name+'.glb')).buffer,'')
  const vehicle = await load('sj413q')
  vehicle.index = indexVehicle(vehicle.scene)
  const groups = Object.fromEntries(vehicle.scene.children.map(g=>[g.userData.id,g]))
  const rig = trailRig(vehicle)
  groups.roof.visible = false
  groups.left.rotation.y = -.9
  for (const coils of [false,true]) {
    if (coils) mountSuspension(vehicle,(await load('espirales')).scene)(true,new Set())
    rig.bind()
    const pose = sample(25,coils)
    rig.pose(25,pose)
    vehicle.scene.updateMatrixWorld(true)
    for (const [k,id] of ['fl','fr','rl','rr'].entries()) {
      const center = new Vector3(k<2?0:wheelbase,0,k%2?-.61:.61).applyMatrix4(groups[id].matrixWorld)
      assert.ok(Math.abs(center.y-pose.wheels[k])<.002)
    }
    rig.draw('frame',()=>assert.equal(groups.frame.visible,false))
    rig.draw('bare',()=>assert.equal(groups.left.visible,false))
    rig.draw('gear',()=>{
      assert.ok(groups.axles.visible && groups.fl.visible && !groups.body.visible)
      groups.axles.traverseVisible(mesh=>{
        if(mesh.isMesh) assert.ok(mesh.geometry.hasAttribute('trailMount') && mesh.customDepthMaterial)
      })
    })
    assert.ok(groups.frame.visible && groups.left.visible && !groups.roof.visible)
  }
  rig.reset()
  assert.equal(groups.left.rotation.y,-.9)
  for(const g of [vehicle.scene,groups.fl,groups.fr,groups.rl,groups.rr]){
    assert.equal(g.position.length(),0)
    assert.equal(g.quaternion.w,1)
  }
})
