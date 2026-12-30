import { rideChart } from './ride-chart.js'
import { createElement, Play, Pause } from 'lucide'
import { length, pace, sectors, wrap } from './trail-motion.js'

const id = name => document.getElementById(name)
export function trailPanel(view) {
  const panel = id('trail'), toggle = id('trailPlay'), range = id('trailDistance')
  const shot = id('trailCamera'), mask = id('trailMask')
  const stages = [...id('trailStages').children]
  const values = document.querySelectorAll('#trailReadout div span')
  const chart = rideChart()
  let distance = 0, playing = false, sector, grid, previousMask

  function play(on) {
    playing = on
    const label = on ? 'Pausar recorrido' : 'Reanudar recorrido'
    toggle.title = label
    toggle.setAttribute('aria-label',label)
    toggle.replaceChildren(createElement(on ? Pause : Play,{'aria-hidden':'true'}))
  }
  function scrub(at) {
    distance = at
    view.invalidate()
  }
  range.oninput = () => {
    if (playing) play(false)
    scrub(range.valueAsNumber)
  }
  stages.forEach((button,i)=>{ button.onclick = () => scrub(i*length/sectors.length + [1.95,4,4,1.95][i]) })
  toggle.onclick = () => play(!playing)
  mask.onchange = () => {
    previousMask = null
    panel.dataset.mask = mask.value
    view.invalidate()
  }
  shot.onchange = () => {
    // La caja del depósito y el piso tapan el resorte visto desde abajo.
    // El usuario puede volver a montar todo sin abandonar la cámara.
    const axle = shot.value === 'front' || shot.value === 'rear'
    if (axle && !previousMask) {
      previousMask = mask.value
      mask.value = 'gear'
    } else if (!axle && previousMask) {
      mask.value = previousMask
      previousMask = null
    }
    panel.dataset.mask = mask.value
    panel.dataset.camera = shot.value
    view.invalidate()
  }
  return {
    get active() { return !panel.hidden },
    start(vehicle) {
      grid = view.grid.visible
      view.startTrail(vehicle)
      id('viewer').classList.add('driving')
      panel.hidden = false
      distance = 0
      sector = -1
      shot.value = 'orbit'
      mask.value = 'all'
      mask.onchange()
      shot.onchange()
      play(true)
      toggle.focus({preventScroll:true})
    },
    stop() {
      if (panel.hidden) return
      id('rideReport').close()
      panel.hidden = true
      id('viewer').classList.remove('driving')
      view.stopTrail()
      view.grid.visible = grid
    },
    tick(dt) {
      const advance = playing && !document.querySelector('dialog[open]') && id('quickSuspension').querySelector('p').hidden
      if (advance) distance += dt*pace*Number(id('trailSpeed').value)
      const pose = view.drive(distance,shot.value,mask.value,advance)
      if (!pose) return
      const s = wrap(distance)
      const i = Math.floor(s*stages.length/length)
      chart(s,i,pose.coils)
      if (i !== sector) {
        stages.forEach((button,k)=>button.setAttribute('aria-pressed',String(i===k)))
        sector = i
      }
      if (advance || range.valueAsNumber!==distance) range.value = !advance && distance===length ? length : s
      id('trailMeters').textContent = s.toFixed(1)+' m'
      pose.travel.forEach((value,k)=>{
        const mm = Math.round(value*1000)
        const text = (mm>0?'+':'')+mm+' mm'
        if(values[k].textContent!==text) values[k].textContent=text
      })
    },
  }
}
