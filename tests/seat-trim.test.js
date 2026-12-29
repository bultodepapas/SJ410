import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

const json = async name => JSON.parse(await readFile(new URL('../'+name+'.json',import.meta.url)))
const report = name => json('docs/apoyacabezas/datos/'+name)

test('R48 mantiene las piezas de R47 y solo cambia los apoyacabezas y los refuerzos del piso', async () => {
  const base = await json('docs/combustion/datos/vehiculo')
  const copy = await report('SJ413Q_1984_R48')
  assert.equal(copy.input,base.sha256)
  assert.deepEqual(copy.owner_photos,{})
  const before = await json('docs/combustion/datos/sistemas')
  const after = await report('sistemas')
  for (const [part,group] of Object.entries(before)) assert.equal(after[part],group,part)
  const {nuevos,revisados,iguales} = await report('comparacion')
  assert.equal(iguales,9592)
  assert.equal(revisados.length,8)
  assert.equal(nuevos.length,6)
  for (const part of revisados) assert.match(part,/^(Head restraint(\.001)?|SJ [ID] \/ Apoyacabezas · (Canto [AB]|Corona))$/)
  const trace = await json('web/src/pieces')
  for (const part of nuevos) {
    const group = part.startsWith('R48 / Travesaño') ? 'body' : 'cabin'
    assert.equal(after[part],group,part)
    const index = trace.objects.indexOf(part)
    assert.ok(index>0 && trace.branches[group].some(runs=>runs.some((n,i)=>i%2===0 && n===index)),part)
  }
})

test('los cuatro vivos siguen el vinilo y los travesaños llegan al plano inferior de las guías', async () => {
  const bank = await report('estudio')
  const car = await report('control')
  const fit = await report('ajuste')
  const contacts = await report('contactos')
  assert.equal(bank.scenes,1)
  assert.equal(car.scenes,23)
  for (const key of ['frame','camera','objects','meshes','curves']) assert.equal(bank[key],car[key])
  assert.equal(car.objects,170)
  for (const [side,suffix] of [['I',''],['D','.001']]) {
    const name = 'Head restraint'+suffix
    const [min,max] = contacts.bounds_mm[name]
    assert.equal(max[1]-min[1],288)
    assert.equal(max[2]-min[2],143)
    for (const end of ['A','B']) {
      const line = 'SJ '+side+' / Apoyacabezas · Vivo '+end
      assert.ok(contacts.within.some(([a,b])=>a===name && b===line))
      assert.ok(fit[side].separacion_vivos_max_mm[end]<=0)
    }
    const gap = fit[side].distancia_carriles_mm
    assert.equal(gap.length,2)
    assert.ok(gap.every(value=>Math.abs(value)<.001))
    assert.deepEqual(contacts[31].filter(([k])=>k==='R48 / Travesaño '+side),
      [['R48 / Travesaño '+side,'Cabin pan'+suffix]])
  }
  for (const frame of [105,112,119]) assert.deepEqual(contacts[frame],[])
})
