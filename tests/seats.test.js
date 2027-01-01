import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

const data = async file => JSON.parse(await readFile(new URL('../docs/'+file+'.json', import.meta.url)))
const report = name => data('asientos/datos/'+name)

test('R46 solo sustituye la tapicería y los mecanismos de las sillas', async () => {
  const base = await data('pistones/datos/sistemas')
  const current = await report('sistemas')
  const copy = await report('SJ413Q_1984_R46')
  const {created,removed} = await report('asientos')
  assert.equal(copy.input,(await data('pistones/datos/vehiculo')).sha256)
  assert.deepEqual(copy.owner_photos,{})
  assert.equal(copy.frame,31)
  assert.equal(removed.length,92)
  assert.equal(created.length,164)
  for (const key of removed) {
    assert.ok(['cabin','cabin_rear'].includes(base[key]))
    delete base[key]
  }
  for (const key of created) {
    assert.equal(current[key],key.startsWith('Rear ') ? 'cabin_rear' : 'cabin')
    delete current[key]
  }
  assert.deepEqual(current,base)
  assert.equal(Object.keys(base).length,9336)
})

test('el banco comparte las piezas verificadas y queda libre del guarnecido de ambas puertas',async () => {
  const bank = await report('estudio')
  const car = await report('control')
  for (const field of ['meshes','curves','objects','camera','frame']) assert.equal(bank[field],car[field])
  assert.equal(bank.scenes,1)
  const check = await report('contactos')
  const names = new Set(check.within.concat(check[31]).flat())
  for (const name of (await report('asientos')).created) assert.ok(names.has(name),name)
  for (const [,other] of check[31]) {
    assert.match(other,/^(Under seat riser|Footwell mat|Slide \/ foot|Seat \/ release grip)(\.\d+)?$/)
  }
  assert.deepEqual(check.angle_31,[0,0])
  for (const frame of [105,112,119]) {
    assert.deepEqual(check[frame],[])
    const [left,right] = check['angle_'+frame]
    assert.ok(left<0 && right>0)
  }
  assert.ok(Math.abs(check.angle_119[1]-54*Math.PI/180)<.00001)
})

test('el visor conserva la selección individual de la tapicería, las guías y los mecanismos', async () => {
  const {created} = await report('asientos')
  const {objects,branches} = JSON.parse(await readFile(new URL('../web/src/pieces.json', import.meta.url)))
  const labels = new Set()
  for (const runs of branches.cabin) {
    for (let i = 0; i < runs.length; i += 2) labels.add(objects[runs[i]])
  }
  // La unidad fotografiada U87 tiene la zona de carga despejada.
  const rear = created.filter(name => /^Rear (bench|backrest)/.test(name))
  assert.equal(rear.length, 18)
  assert.ok(rear.every(name => !labels.has(name)))
  assert.deepEqual(created.filter(name => !rear.includes(name) && !labels.has(name)).sort(), [
    'SJ D / Ranura 0','SJ D / Ranura 1','SJ I / Ranura 0','SJ I / Ranura 1',
  ])
})
