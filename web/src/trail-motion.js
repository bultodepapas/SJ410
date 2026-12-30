// Circuito circular en metros. El origen longitudinal es el centro del carro.
// El borde exterior de la pista queda a la izquierda (+Z en el GLB).
export const length = 84
export const radius = length / (2 * Math.PI)
export const wheelbase = 2.03
export const tire = .354
export const pace = 2.8
export const sectors = ['Baches', 'Cruce de ejes', 'Serrucho', 'Lomos']
export const wrap = s => s - Math.floor(s / length) * length
const bump = (s, width) => Math.abs(s) < width ? .5 + .5 * Math.cos(Math.PI * s / width) : 0
const ruts = [-.61, .61]
const holes = [[3,1],[6,0],[8,1],[11,0],[14,0],[16,1]]
const tau = 2 * Math.PI

export function profile(distance, z) {
  const s = wrap(distance)
  // Ondulación, huellas, cuneta y talud. Las ruedas leen la misma superficie que se dibuja.
  const bank = Math.abs(z)
  let h = .024 * Math.sin(tau*s/14) + .012 * Math.sin(tau*s/4)
  h += .006 * Math.sin(tau*s/.75 + z*2) + .004 * Math.cos(tau*s/.42 - z*5)
  h -= .021 * bump(bank - .61, .32)
  if (bank > 1.45) {
    h += (.18 + .11 * Math.sin(s*tau/7 + z) + .04*Math.sin(3*z)) * bump(bank-3.5, 1.9)
    h += Math.min(1, bank-1.45) * .042 * Math.sin(7*z+tau*s/3)
  }
  if (s < 21) {
    for (const [at, side] of holes) h -= .115 * bump(s-at,.61) * bump(z-ruts[side],.47)
  } else if (s < 42) {
    // El desfase de media longitud de onda pone las ruedas en diagonales opuestas.
    h += (.018 + .096 * Math.sin((s-21)*Math.PI/wheelbase) * Math.sin(z*2.5)) *
      Math.min(1,(s-21)/2,(42-s)/2) * bump(Math.max(0,bank-1),1)
  } else if (s < 63) {
    h += .032 * Math.sin((s-42)*tau/.84 + z*.6) * Math.min(1,(s-42)/2,(63-s)/2) * bump(bank,2.5)
  } else {
    for (const at of [66,71,76,80]) h += .175 * bump(s-at-z*.34,1.2) * bump(Math.max(0,bank-1),1.1)
  }
  return h - tire
}

// Envolvente circular del neumático, en vez de hundir el cubo hasta el fondo de cada hueco.
export function contact(s, x, z) {
  let y = -Infinity
  for (let i=-7; i<=7; i++) {
    const dx = i*.035, a = wheelbase/2 - x + dx
    const station = s + radius*Math.atan2(a, radius+z)
    const side = Math.hypot(a, radius+z)-radius
    y = Math.max(y, profile(station,side) + Math.sqrt(tire*tire-dx*dx))
  }
  return y
}

// Dos respuestas amortiguadas ilustrativas, sin datos medidos de rigidez.
// Integrar por distancia fija a la velocidad del ensayo permite comparar exactamente
// la misma pose al retroceder, pausar, cambiar de montaje o reproducir a 0,25×.
const samples = 4200
const paths = new Map()
function solve(coils) {
  const step = length/samples
  const dt = step/pace
  const omega = tau * (coils ? 1.35 : 2.1)
  const damping = coils ? .38 : .53
  const track = Array.from({length:samples}, (_,i) => {
    const s = i*step
    const wheels = [contact(s,0,.61),contact(s,0,-.61),contact(s,wheelbase,.61),contact(s,wheelbase,-.61)]
    const [a,b,c,d] = wheels
    return { wheels, target: [(a+b)/2,(c+d)/2,(a-b+c-d)/2.44] }
  })
  const state = [0,0,0], velocity = [0,0,0]
  // La primera vuelta estabiliza el filtro en la unión del recorrido.
  for (let lap=0;lap<2;lap++) for (const pose of track) {
    for (let j=0;j<3;j++) {
      const w = j===2 ? omega*1.12 : omega
      velocity[j] += (w*w*(pose.target[j]-state[j])-2*damping*w*velocity[j])*dt
      state[j] += velocity[j]*dt
    }
    if (lap) pose.body = state.slice()
  }
  return track
}

export function sample(distance, coils) {
  if (!paths.has(coils)) paths.set(coils, solve(coils))
  const track = paths.get(coils), u = wrap(distance)*samples/length
  const i = Math.floor(u), a = track[i%samples], b = track[(i+1)%samples]
  const mix = (x,y) => x.map((v,j) => v+(y[j]-v)*(u-i))
  const wheels = mix(a.wheels,b.wheels)
  const [front,rear,roll] = mix(a.body,b.body)
  const travel = wheels.map((y,k) => y-(k<2?front:rear)-(k%2?-.61:.61)*roll)
  return { wheels, front, rear, roll, travel }
}
