import test from 'node:test'
import assert from 'node:assert/strict'
import { suspension, runLap, metrics, obstacle } from '../web/src/ride.js'
import { lap, roadAt, length, pace } from '../web/src/trail-motion.js'

function close(x,y,tolerance=1e-5) {
  assert.ok(Math.abs(x-y)<tolerance, x+' ≠ '+y)
}

test('RMS de una senoide sin rectificar y tiempo sin carga en el intervalo seleccionado',()=>{
  const signal = Array.from({length:1000},(_,i)=>3*Math.sin(2*Math.PI*i/1000))
  const stats = metrics(signal,signal.map((_,i)=>i<20?0:1000),.001,0,500)
  close(stats.rms,3/Math.SQRT2)
  close(stats.peak,3)
  close(stats.unloaded,20)
})

for (const coils of [false,true]) {
  const name = coils ? 'D86' : 'Ballestas'
  test(name+' en reposo y en compresión simétrica',()=>{
    const car = suspension(coils), road = [0,0,0,0]
    car.step(road,road,.001,(q,a,loads)=>{
      assert.ok(q.every(y=>y===0) && a.every(y=>y===0))
      close(loads.reduce((a,b)=>a+b),1050*9.81)
    })
    for (let i=0;i<2000;i++) {
      road.fill(i<200?.03:0)
      car.step(road,road,.001,(q,a,loads)=>{
        for (const k of [2,4,6]) close(q[k],0,1e-10)
        assert.ok(loads.every(f=>f>=0))
        if (i===1999) assert.ok(q.every(y=>Math.abs(y)<.001))
      })
    }
  })

  // Regresión del integrador y referencia de prueba(..., 'dos', pista, dt=.001) del taller
  // (Unificada, Ballesta supuesta y Confort D86). Sin envolvente de rueda.
  test(name+' reproduce el hueco unilateral a 24 km/h y el lomo a 25 km/h',()=>{
    for (const hole of [true,false]) {
      const expected = coils ? (hole ? [.70836,3.74050,175] : [.47992,1.71716,0])
        : (hole ? [.77617,4.24667,170] : [.65377,2.51720,0])
      const run = obstacle(hole,coils)
      const result = metrics(run.driver,run.minLoad,run.dt)
      close(metrics(run.bench,run.minLoad,run.dt).rms,
        coils ? (hole ? .92768 : .97232) : (hole ? 1.02029 : 1.49807))
      close(result.rms,expected[0])
      close(result.peak,expected[1])
      close(result.unloaded,expected[2])
    }
  })

  test(name+' converge con medio paso en la pista y avisa de extrapolaciones',()=>{
    const base = lap(coils), fine = runLap(roadAt,length/pace,coils,60000)
    if (coils) {
      assert.ok(base.margin.some(y=>y<0))
      assert.ok(base.margin.subarray(15000,22500).every(y=>y>0))
    }
    for (const key of ['driver','bench']) for (let i=0;i<4;i++) {
      const stats = (r,n) => metrics(r[key],r.minLoad,r.dt,i*n,(i+1)*n)
      const a = stats(base,7500), b = stats(fine,15000)
      close(a.rms,b.rms,.002)
      close(a.peak,b.peak,.02)
      close(a.unloaded,b.unloaded,1.1)
    }
  })
}
