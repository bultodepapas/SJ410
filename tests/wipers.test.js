import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { AnimationMixer, LoopOnce } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { internalSystems } from '../web/src/internals.js'
import { setupWipers } from '../web/src/wipers.js'

const load = name => readFile(new URL('../'+name,import.meta.url))
const [contact, motion, vehicle] = await Promise.all(['contactos','barrido','vehiculo']
  .map(async name => JSON.parse(await load('docs/parabrisas/datos/'+name+'.json'))))

test('R37 reabre sin interferencias entre los 25 pares del montaje comprobado', () => {
  assert.equal(vehicle.objects,9274)
  assert.equal(vehicle.frame,31)
  assert.equal(contact.sha256,vehicle.sha256)
  assert.equal(motion.sha256,vehicle.sha256)
  assert.equal(Object.values(contact.before).filter(Boolean).length,23)
  assert.deepEqual(contact.reopened,contact.after)
  assert.equal(Object.keys(contact.after).length,25)
  for (const key of Object.keys(contact.before)) assert.equal(contact.reopened[key],0,key)
  assert.equal(Object.keys(contact.topology).length,17)
  for (const [name,[edges,faces,volume]] of Object.entries(contact.topology)) {
    assert.equal(edges+faces,0,name)
    assert.ok(volume>0,name)
  }
})

test('la goma apoya sobre el mamparo y el marco en las 325 secciones de F31', async () => {
  const support = JSON.parse(await load('docs/parabrisas/datos/apoyo.json'))
  assert.equal(support.sha256,vehicle.sha256)
  assert.equal(support.frame,31)
  assert.equal(support.samples.length,325)
  for (const [x,y,wall,base,top,sill] of support.samples) {
    assert.ok([wall,base,top,sill].every(Number.isFinite),[x,y].join(','))
    assert.ok(Math.abs(wall-base)<.001 && Math.abs(top-sill)<.001)
    assert.ok(Math.abs(top-base-2)<.001)
  }
})

test('el GLB sigue el barrido de ambos ejes y las dos gomas vuelven al reposo', async t => {
  const data = await load('web/public/model/wipers.glb')
  assert.equal(createHash('sha256').update(data).digest('hex'),motion.glb)
  const {scene,animations} = await new GLTFLoader().parseAsync(
    data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'')
  const systems = internalSystems(scene)
  assert.deepEqual(systems.map(g=>g.meshes.length),[42,42,82,33])
  assert.equal(animations.length,1)
  assert.equal(animations[0].duration,3)
  const arms = systems.slice(0,2).reverse().map(g =>
    g.meshes.find(m=>m.userData.part==='contact lip').parent)
  const active = {systems}
  setupWipers(active)
  assert.equal(active.arm,arms[1])
  const mixer = new AnimationMixer(scene)
  const clip = mixer.clipAction(animations[0]).setLoop(LoopOnce,1).play()
  clip.paused = clip.clampWhenFinished = true
  assert.equal(motion.samples.length,289)
  let error = 0
  for (const [step,row] of motion.samples.entries()) {
    clip.time = step / 96
    mixer.update(0)
    for (const [i,pose] of row.entries()) {
      assert.equal(pose.glass+pose.bearing,0)
      assert.ok(pose.ends_mm.every(d=>d>0 && d<.005))
      if (step===144) assert.ok(Math.abs(pose.angle-70)<.001)
      if (step===288) assert.equal(pose.displacement_mm,0)
      const angle = arms[i].quaternion.angleTo(active.rest)*180/Math.PI
      const delta = Math.abs(angle-pose.angle)
      if (step%4===0) assert.ok(delta<.01,'F'+(333+step/4)+' error '+delta)
      error = Math.max(error,delta)
    }
  }
  t.diagnostic('Desviación angular máxima entre muestras de Blender y GLB en grados, '+error.toFixed(5))
  assert.ok(error<.1)
})
