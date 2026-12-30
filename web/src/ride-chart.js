import { lap, length, pace, sectors } from './trail-motion.js'
import { metrics, obstacle } from './ride.js'

const id = name => document.getElementById(name)
const colors = ['#006b74','#b44214']
function compare(section,seat) {
  const isolated = section>sectors.length
  const hole = section===sectors.length+1
  const runs = [false,true].map(coils=>isolated ? obstacle(hole,coils) : lap(coils))
  const speed = isolated ? (hole ? 24 : 25)/3.6 : pace
  const conditions = !isolated ? 'Dos ocupantes · 10,08 km/h · 1.000 muestras/s' : hole ?
    'Hueco izquierdo de 45 mm y 0,60 m de largo · 24 km/h · Dos ocupantes · 1.000 muestras/s' :
    'Lomo de 55 mm y 3,60 m de largo · 25 km/h · Dos ocupantes · 1.000 muestras/s'
  const size = runs[0].driver.length
  const width = size/sectors.length
  const full = section>=sectors.length
  const start = full ? 0 : section*width, end = full ? size : start+width
  const stats = runs.map(r=>metrics(r[seat],r.minLoad,r.dt,start,end))
  const delta = stats[0].rms ? (stats[1].rms/stats[0].rms-1)*100 : null
  const outside = runs[1].margin.subarray(start,end).some(m=>m<0)
  return {runs,seat,start,end,size,stats,delta,outside,isolated,conditions,speed}
}

function cursor(root,data,s) {
  const x = (s/length*data.size-data.start)/(data.end-data.start)
  const line = root.querySelector('.rideCursor')
  line.hidden = data.isolated || x<0 || x>1
  line.style.left = x*100+'%'
}

// Solo se redibuja al cambiar el intervalo, el montaje o el tamaño.
function plot(root,data,active) {
  const canvas = root.querySelector('canvas')
  const w = canvas.clientWidth, h = canvas.clientHeight
  if (!w || !h) return
  const ratio = Math.min(devicePixelRatio,2)
  canvas.width = w*ratio
  canvas.height = h*ratio
  const ctx = canvas.getContext('2d')
  ctx.scale(ratio,ratio)
  const {stats,start,end,runs,seat} = data
  const limit = Math.ceil(Math.max(stats[0].peak,stats[1].peak))
  const x = i => (i-start)*w/(end-start)
  ctx.fillStyle = '#e897231f'
  let from = null
  for (let i=start;i<=end;i++) {
    if (i<end && runs[1].margin[i]<0) from ??= i
    else if (from!==null) {
      ctx.fillRect(x(from),0,Math.max(1,x(i)-x(from)),h)
      from = null
    }
  }
  ctx.fillStyle = '#a6b4bb'
  ctx.fillRect(0,Math.floor(h/2),w,1)
  if (root.id==='rideReport') {
    ctx.fillStyle = '#d3dce1'
    for (let i=1;i<4;i++) ctx.fillRect(w*i/4,0,1,h)
    ctx.fillStyle = '#354b57'
    ctx.font = '12px system-ui'
    ctx.fillText('+'+limit,2,12)
    ctx.fillText('0',2,h/2-3)
    ctx.fillText('−'+limit,2,h-3)
  }
  for (const i of [1-active,active]) {
    const signal = runs[i][seat]
    ctx.beginPath()
    ctx.lineJoin = 'round'
    ctx.strokeStyle = colors[i]
    ctx.lineWidth = i===active ? 2 : 1.35
    if (i===0) ctx.setLineDash([5,2])
    else ctx.setLineDash([])
    for (let j=start;j<end;j++) ctx.lineTo(x(j),h/2-signal[j]*(h/2-2)/limit)
    ctx.stroke()
  }
}

function percent(value) {
  return value===null ? '—' : (value>0?'+':'')+value.toFixed(1)+'%'
}

function download({runs,seat,start,end,speed}) {
  const [a,b] = runs
  const rows = ['s,m,leaf_'+seat+'_m_s2,d84_'+seat+'_m_s2,leaf_min_load_N,d84_min_load_N,d84_margin_mm']
  for (let i=start;i<end;i++) rows.push([
    (i*a.dt).toFixed(3),(i*speed*a.dt).toFixed(4),a[seat][i].toFixed(6),b[seat][i].toFixed(6),
    a.minLoad[i].toFixed(2),b.minLoad[i].toFixed(2),(b.margin[i]*1000).toFixed(3),
  ].join(','))
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([rows.join('\r\n')],{type:'text/csv'}))
  link.download = 'SJ410-'+seat+'-'+(start*a.dt*speed).toFixed(0)+'-'+(end*a.dt*speed).toFixed(0)+'m.csv'
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),10000)
}

export function rideChart() {
  const chart = id('rideChart'), report = id('rideReport')
  const scope = id('rideScope'), seat = id('rideSeat')
  let live, detail, section, active, distance
  function show() {
    detail = compare(Number(scope.value),seat.value)
    id('rideConditions').textContent = detail.conditions
    plot(report,detail,active)
    cursor(report,detail,distance)
    id('rideTicks').replaceChildren(...Array.from({length:5},(_,i)=>{
      const tick = document.createElement('span')
      const n = detail.start+i*(detail.end-detail.start)/4
      tick.textContent = detail.isolated ? n*detail.runs[0].dt+' s' : n*length/detail.size+' m'
      return tick
    }))
    report.querySelectorAll('tbody tr').forEach((row,i)=>{
      const field = ['rms','peak','unloaded'][i]
      row.querySelectorAll('td').forEach((cell,k)=>{
        cell.textContent = detail.stats[k][field].toFixed(i===2?0:2)
      })
    })
    id('rideDelta').querySelector('strong').textContent = percent(detail.delta)
    id('rideDelta').lastElementChild.textContent = detail.delta<0 ? 'Menor vibración RMS' :
      detail.delta>0 ? 'Mayor vibración RMS' : 'Sin cambio'
    id('rideWarning').hidden = !detail.outside
  }
  chart.onclick = () => {
    if (!live) return
    scope.value = String(section)
    report.showModal()
    show()
  }
  scope.onchange = seat.onchange = show
  id('rideClose').onclick = () => report.close()
  id('rideExport').onclick = () => download(detail)
  const resize = new ResizeObserver(()=>{
    if (live) plot(chart,live,active)
    if (report.open) plot(report,detail,active)
  })
  resize.observe(chart.querySelector('canvas'))
  resize.observe(report.querySelector('canvas'))
  return (s,i,coils) => {
    distance = s
    if (section!==i || active!==Number(coils)) {
      section = i
      active = Number(coils)
      chart.dataset.active = coils ? 'coil' : 'leaf'
      live = compare(i,'driver')
      chart.querySelectorAll('b').forEach((value,k)=>value.textContent=live.stats[k].rms.toFixed(2))
      chart.querySelector('strong').textContent = percent(live.delta)+(live.outside?' ⚠':'')
      plot(chart,live,active)
    }
    cursor(chart,live,s)
  }
}
