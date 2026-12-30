// SI, desplazamientos alrededor del equilibrio estático, positivo hacia arriba.
// Dos ocupantes de 75 kg. Las curvas son hipótesis del estudio, ver ensayo-suspension.md.
export const wheelbase = 2.03
export const tracks = [.605,.610] // semivías
const rear = 900*(1-.505) + 150*1.24/wheelbase
const sprung = [1050-rear-108,rear-94]
const cg = wheelbase*sprung[1]/848
const lever = [-cg,wheelbase-cg]
const inertia = [848,790,265,108,108*.455**2,94,94*.465**2]
const stopArm = [.32,.435]
const preload = [(1050-rear)*9.81/2,rear*9.81/2]
const leaf = {
  k:[24000,28000], spring:[.32,.435], damper:[.39,.37], gap:[.050,.073],
  stop:5e6, compression:.75, slope:.42, friction:65,
  c:sprung.map((m,i)=>2*.34*Math.sqrt([24000,28000][i]*m/2)),
}
const coil = {
  k:[15500,15000], spring:[.412,.325], damper:[.404,.320], gap:[.055,.057],
  stop:3.5e6, compression:.825, slope:.90, friction:0, c:[1500,1350],
}

// q = altura, cabeceo y balanceo de la caja, altura y balanceo de cada puente.
// Las reacciones de muelle, amortiguador y tope tienen brazos distintos.
export function suspension(coils) {
  const p = coils ? coil : leaf
  const q = new Float64Array(7), v = q.slice(), a = q.slice()
  const mq = q.slice(), mv = q.slice(), ma = q.slice()
  const loads = new Float64Array(4)
  function evaluate(pos,vel,out,road) {
    out.fill(0)
    for (let i=0;i<2;i++) {
      const h = 3+2*i, x = lever[i], t = tracks[i]
      const dz = pos[h]-pos[0]-x*pos[1], dv = vel[h]-vel[0]-x*vel[1]
      const dr = pos[h+1]-pos[2], vr = vel[h+1]-vel[2]
      const bar = i===0 ? 5200*dr : 0
      out[2] += bar
      out[h+1] -= bar
      for (let j=0;j<2;j++) {
        const s = j ? -1 : 1, k = 2*i+j
        const w = s*p.spring[i], d = s*p.damper[i], b = s*stopArm[i]
        const tire = 175000*(road[k]-pos[h]-s*t*pos[h+1])
        loads[k] = Math.max(0,preload[i]+tire)
        const fs = p.k[i]*(dz+w*dr) + p.friction*Math.tanh((dv+w*vr)/.015)
        const vd = dv+d*vr, speed = Math.abs(vd), compress = vd>=0
        const fast = compress ? .625 : .40
        const effective = speed+(p.slope-1)*Math.max(0,speed-.14)
          + (coils ? (fast-p.slope)*Math.max(0,speed-.46) : 0)
        const fd = p.c[i]*(compress ? p.compression : p.compression-2)*effective
        const ft = p.stop*Math.max(0,dz+b*dr-p.gap[i])**2
        const force = fs+fd+ft, torque = w*fs+d*fd+b*ft
        const normal = loads[k]-preload[i]
        out[0] += force
        out[1] += x*force
        out[2] += torque
        out[h] += normal-force
        out[h+1] += s*t*normal-torque
      }
    }
    for (let i=0;i<7;i++) out[i] /= inertia[i]
  }
  // Punto medio explícito. Registrar antes de avanzar mantiene alineados
  // la excitación, el estado, las cargas y las aceleraciones que se dibujan.
  function step(road,midRoad,dt,record) {
    evaluate(q,v,a,road)
    if (record) record(q,a,loads)
    for (let i=0;i<7;i++) {
      mq[i] = q[i]+v[i]*dt/2
      mv[i] = v[i]+a[i]*dt/2
    }
    evaluate(mq,mv,ma,midRoad)
    for (let i=0;i<7;i++) {
      q[i] += mv[i]*dt
      v[i] += ma[i]*dt
    }
  }
  return {step}
}

export function runLap(road, seconds, coils, count=30000, warmup=true) {
  const dt = seconds/count
  const {step} = suspension(coils)
  const series = () => new Float32Array(count)
  const front = series(), rear = series(), roll = series()
  const wheels = Array.from({length:4},series)
  const driver = series(), bench = series(), minLoad = series()
  const r = new Float64Array(4), mid = r.slice()
  const margin = coils ? series() : null
  let n
  function record(q,a,loads) {
    front[n] = q[0]+lever[0]*q[1]
    rear[n] = q[0]+lever[1]*q[1]
    roll[n] = q[2]
    for (let i=0;i<2;i++) {
      const h = 3+2*i
      wheels[2*i][n] = q[h]+tracks[i]*q[h+1]
      wheels[2*i+1][n] = q[h]-tracks[i]*q[h+1]
    }
    if (margin) {
      // Referencia provisional en los topes, no en el centro de la rueda.
      let reserve = Infinity
      for (let i=0;i<2;i++) {
        const dz = q[3+2*i]-q[0]-lever[i]*q[1]
        const tilt = stopArm[i]*Math.abs(q[4+2*i]-q[2])
        reserve = Math.min(reserve,(i ? .090 : .067)-dz-tilt,(i ? .092 : .088)+dz-tilt)
      }
      margin[n] = reserve
    }
    driver[n] = a[0]+(1.24-cg)*a[1]+.31*a[2]
    bench[n] = a[0]+(1.96-cg)*a[1]+.31*a[2]
    minLoad[n] = Math.min(loads[0],loads[1],loads[2],loads[3])
  }
  // Una vuelta de estabilización con el mismo perfil periódico.
  for (let lap=warmup?0:1;lap<2;lap++) for (n=0;n<count;n++) {
    road(n/count,r)
    road((n+.5)/count,mid)
    step(r,mid,dt,lap ? record : null)
  }
  return {front,rear,roll,wheels,driver,bench,minLoad,margin,dt}
}

export function metrics(signal,loads,dt,start=0,end=signal.length) {
  let sum=0, peak=0, lost=0
  for (let i=start;i<end;i++) {
    const y = signal[i]
    sum += y*y
    peak = Math.max(peak,Math.abs(y))
    if (loads[i]===0) lost++
  }
  return {rms:Math.sqrt(sum/(end-start)),peak,unloaded:lost*dt*1000}
}

// Dos entradas aisladas del banco numérico. La excitación especificada
// se aplica directamente a cada neumático y parte del reposo sobre plano.
export function obstacle(hole,coils) {
  const speed = (hole ? 24 : 25)/3.6
  const seconds = hole ? 3 : 4
  const width = hole ? .60 : 3.60
  function profile(u,out) {
    const x = speed*(u*seconds-.4)
    for (let i=0;i<2;i++) {
      const p = x-wheelbase*i
      const y = p>0 && p<width ? (hole ? -.045 : .055)*Math.sin(Math.PI*p/width)**2 : 0
      out[2*i] = y
      out[2*i+1] = hole ? 0 : y
    }
  }
  return runLap(profile,seconds,coils,seconds*1000,false)
}
