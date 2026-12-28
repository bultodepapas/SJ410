import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { readFile } from 'node:fs/promises'
import { continuity } from '../web/src/continuity.js'
import net from '../web/src/red.json' with { type:'json' }

const {nodes,edges,routes,fuses} = net
const byId = Object.fromEntries(routes.map(r => [r.id,r]))
const active = (id,key,fault) => continuity(byId[id],key,fault).active
const report = async name => JSON.parse(await readFile(new URL('../docs/electricidad/datos/'+name+'.json',import.meta.url)))

test('R43 conserva por separado los 83 objetos instalados y los trazos de la escena 14',async () => {
  const [ev,systems,copy] = await Promise.all(['electricidad','sistemas','SJ413Q_1984_R43'].map(report))
  assert.equal(copy.frame,31)
  assert.deepEqual(copy.owner_photos,{})
  assert.equal(ev.tests.shared_schematic_curves,0)
  assert.equal(Object.keys(ev.physical).length,83)
  for (const item of Object.values(ev.physical)) {
    assert.equal(systems[item.object],item.system)
    if ('bad' in item) {
      assert.equal(item.bad,0)
      assert.ok(item.volume_mm3>0)
    }
  }
  assert.equal(Object.keys(systems).filter(k=>k.startsWith('R43 / ')).length,83)
  assert.deepEqual(ev.routes,Object.fromEntries(routes.map(r => [r.id,r.path])))
  assert.deepEqual(ev.connections,Object.fromEntries(Object.entries(edges).map(([k,v]) => [k,v.kind])))
})

test('54 recorridos sin tramos huérfanos, coordenadas finitas y continuidad de extremos',() => {
  assert.equal(Object.keys(byId).length,54)
  assert.equal(Object.keys(nodes).length,109)
  const seen = new Set()
  for (const {path,mode,id} of routes) {
    assert.equal(path.at(-1),mode==='charge'?'CASE':id.startsWith('spark')?'M':'-')
    for (let i=1;i<path.length;i++) {
      const a=path[i-1], b=path[i], k=a+'>'+b
      const pts=edges[k].points
      seen.add(k)
      assert.deepEqual(pts[0],nodes[a].p)
      assert.deepEqual(pts.at(-1),nodes[b].p)
      assert.ok(pts.length>=2 && pts.every(p=>p.length===3 && p.every(Number.isFinite)),k)
    }
  }
  assert.deepEqual(seen,new Set(Object.keys(edges)))
  assert.equal(seen.size,165)
})

test('cada fusible de la figura 21-14 aísla solo su grupo de consumidores',() => {
  assert.deepEqual(fuses.map(([,amp])=>amp),[10,10,10,10,10,15,15,15,15,15,10,5,5,5])
  for (const [f] of fuses) {
    assert.ok(routes.some(r => r.path.includes(f)))
    for (const r of routes) for (const k of ['off','acc','on','start','run']) {
      const protectedByFuse = r.path.includes(f) || (f==='IGF' && ['charge','fire'].includes(r.mode))
      assert.equal(active(r.id,k,f), !protectedByFuse && active(r.id,k),[r.id,k,f].join('/'))
    }
  }
  assert.equal(active('DIPL','off','HL'),false)
  assert.equal(active('HIGHR','off','HL'),true)
  assert.equal(active('DIPR','off','C'),false)
  assert.ok(byId.HIGHR.path.join(' ').endsWith('HR HIGHR HIGH C -'))
  assert.equal(active('REVL','off'),false)
  assert.equal(active('REVR','on','TURN'),false)
  assert.equal(active('hzINDLF','off','TURN'),true)
  assert.equal(active('turnINDLF','off'),false)
  assert.equal(active('turnINDLF','on','HAZ'),true)
  assert.equal(active('RAD','acc'),true)
  assert.equal(active('RAD','start'),false)
  assert.equal(active('park','on','WIP'),false)
  assert.equal(active('XL','off','AUX'),false)
})

test('arranque directo condicionado por S, encendido por inducción y retornos separados',() => {
  assert.deepEqual(byId.starter.path,['+','B','ARM','M','-'])
  for(const id of ['st','starter']) {
    assert.equal(active(id,'start'),true)
    for(const fault of ['CL','FL','M']) assert.equal(active(id,'start',fault),false)
    assert.equal(active(id,'run'),false)
  }
  assert.equal(active('starter','start','IGF'),true)
  assert.equal(active('primary','start','IGF'),false)
  assert.equal(active('spark2','start','CL'),false)
  assert.equal(active('spark2','run','CL'),true)
  assert.deepEqual(routes.filter(r=>r.id.startsWith('spark')).map(r=>r.path[3]),['SP1','SP3','SP4','SP2'])
  assert.equal(active('OIL','on'),true)
  assert.equal(active('OIL','run'),false)
  assert.equal(active('OIL','run','pressure'),true)
  assert.equal(active('FUEL','on','C'),false)
  assert.equal(active('TEMP','on','C'),true)
})

test('la carga y el testigo del terminal L responden al giro del alternador',() => {
  for (const [key,fault,charge,lamp] of [
    ['off','',false,false],['on','',false,true],['run','',true,false],
    ['run','belt',false,true],['run','M',false,false],['run','FL',false,false]
  ]) {
    assert.equal(active('charge',key,fault),charge)
    assert.equal(active('lamp',key,fault),lamp)
  }
})

test('el contacto abierto de un relé deja intacta la excitación de la bobina',() => {
  assert.equal(active('hornCtl','off','relay'),true)
  assert.equal(active('horn','off','relay'),false)
  assert.equal(active('auxcoil','off','relayAux'),true)
  assert.equal(active('ROOF','off','relayAux'),false)
  assert.equal(active('lamp','on','IGF'),false)
  assert.equal(active('charge','run','IGF'),false)
})

test('alojamiento sujeto y conductores separados del manguito y de la gasolina en F31',async () => {
  const {contacts,frame}=await report('contactos')
  const hits = key => contacts['R43 / '+key]
  assert.equal(frame,31)
  assert.equal(Object.keys(contacts).length,83)
  assert.ok(hits('Oreja superior').includes('R43 / Caja de 14 vías'))
  assert.ok(hits('Oreja superior').includes('R26 / Driver / relay bearer'))
  assert.ok(hits('Espárrago de masa').includes('R16 / Firewall stud.002'))
  assert.ok(hits('Negativo a mamparo').includes('R43 / Anillo de masa'))
  for (const pole of ['IG','L']) {
    assert.deepEqual(hits(pole+' alternador'),['Ignition loom plug','R43 / Retén '+pole+' alternador'])
  }
  for (const list of Object.values(contacts)) {
    for (const part of list) assert.doesNotMatch(part,/Manguito inferior|Fuel supply|Battery tie bar|J anchor/)
  }
  for (const [k] of fuses) {
    assert.equal(hits('Fusible '+k).length,3)
    for (const sign of [-1,1]) assert.ok(hits('Lámina '+k+sign).includes('R43 / Caja de 14 vías'))
  }
})
