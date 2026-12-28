import {
  Box3, CatmullRomCurve3, Group, Mesh, MeshBasicMaterial, MeshLambertMaterial, HemisphereLight, DirectionalLight,
  OrthographicCamera, Scene, SphereGeometry, TubeGeometry, Vector3, WebGLRenderer,
} from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import net from './red.json'
import { continuity } from './continuity.js'
import './electrical.css'

const palette = { feed:0xff6258, ig:0xffbc46, signal:0x64caff, earth:0x45e5af, ht:0xe2a4ff, internal:0xe6edf4 }
const point = ([x,y,z]) => new Vector3(x,z,-y).multiplyScalar(.001)
const position = k => point(net.nodes[k].p)
const $ = s => document.querySelector('#wiring '+s)

export function wireViewer(vehicle) {
  const modal = document.querySelector('#wiring')
  const canvas = $('canvas'), panel = $('.wire-panel'), route = $('#wire-route')
  const key = $('#wire-key'), fault = $('#wire-fault'), pulse = $('.wire-pulse')
  const ghost = new MeshLambertMaterial({ color:0x415e77,flatShading:true })
  vehicle.traverse(o => { if (o.isMesh) o.material = ghost })
  for (const r of net.routes) route.add(new Option(r.title, r.id))
  for (const [k] of net.fuses) fault.add(new Option('Fusible '+k, k))

  const scene = new Scene(), camera = new OrthographicCamera(-1,1,1,-1,.01,35)
  const harness = new Group()
  const lamp = new DirectionalLight(0xf3fbff,1.12)
  lamp.position.set(-3,5,2)
  scene.add(vehicle,harness,lamp,new HemisphereLight(0xe8f6ff,0x7d9cbd,1.06))
  const sphere = new SphereGeometry(.011,16,12)
  let renderer, controls, line, selected, running, frame, marks, focus
  const materials = new Map()
  function style(color) {
    if (!materials.has(color)) materials.set(color,new MeshBasicMaterial({color,transparent:true,depthTest:false,depthWrite:false}))
    return materials.get(color)
  }
  const project = p => {
    const {x,y} = p.clone().project(camera)
    return [(1+x)*canvas.clientWidth/2,(1-y)*canvas.clientHeight/2]
  }
  function locate(item,x,y) {
    item.style.transform = 'translate('+x+'px,'+y+'px) translate(-50%,-50%)'
  }
  function draw() {
    if (!modal.open || !line) return
    renderer.render(scene,camera)
    const busy = []
    const list = marks.map((m,i) => i)
    if (focus != null) list.unshift(...list.splice(focus,1))
    for (const i of list) {
      const {tag,p} = marks[i]
      const [x,y] = project(p)
      const shift = (i%2 ? 1 : -1)*20
      // Mantener los indicadores cerca de su borne sin tapar otro número.
      const v = [shift,-shift,shift*2.25,-shift*2.25,shift*3.5,-shift*3.5].find(d =>
        !busy.some(([a,b]) => Math.abs(a-x)<23 && Math.abs(b-y-d)<23))
      tag.hidden = !v
      if (v) {
        locate(tag,x,y+v)
        busy.push([x,y+v])
      }
      tag.classList.toggle('current', i === focus)
    }
    if (focus != null || !running) pulse.hidden = true
    else place(performance.now())
  }
  function place(t) {
    pulse.hidden = false
    locate(pulse,...project(line.getPointAt((t%5500)/5500)))
  }
  function tick(t) {
    if (focus == null) place(t)
    frame = requestAnimationFrame(tick)
  }
  function fit() {
    if (!modal.open || !line) return
    const ar = canvas.clientWidth/canvas.clientHeight
    const area = new Box3().setFromPoints(line.points)
    const target = area.getCenter(new Vector3())
    controls.target.copy(target)
    const size = area.getSize(new Vector3())
    const eye = size.x>1.7 ? [-.43,.87,1.5] : [-.94,1.17,1.4]
    camera.position.copy(target).addScaledVector(new Vector3(...eye),4)
    camera.lookAt(target)
    const inv = camera.quaternion.clone().invert()
    const proj = line.points.map(p => p.clone().sub(target).applyQuaternion(inv))
    const half = Math.max(.27,...proj.map(p => Math.max(Math.abs(p.x)/ar,Math.abs(p.y))))*1.38
    Object.assign(camera,{left:-half*ar,right:half*ar,top:half,bottom:-half,zoom:1})
    camera.updateProjectionMatrix()
    controls.update()
    draw()
  }
  function resize() {
    if (!modal.open) return
    renderer.setSize(canvas.clientWidth,canvas.clientHeight,false)
    fit()
  }
  function highlight(index) {
    if (focus === index) return
    focus = index
    marks.forEach(({mesh,button,tube},i) => {
      if (tube) tube.renderOrder = index === i ? 2.5 : 2
      mesh.scale.setScalar(i === index ? 1.8 : 1)
      button.classList.toggle('current',i === index)
    })
    draw()
  }
  function trace(reset) {
    cancelAnimationFrame(frame)
    selected = net.routes.find(r => r.id === route.value)
    const { path,note,page } = selected
    const result = continuity(selected,key.value,fault.value)
    $('#wire-state').textContent = result.reason
    $('#wire-state').dataset.ok = result.active
    $('#wire-note').textContent = note
    $('.wire-source').textContent = page ? 'Samurai 1986–87 · PDF pág. '+page : 'Accesorios · propuesta sin verificar'
    $('#wire-path').replaceChildren()
    $('.wire-tags').replaceChildren()
    for (const obj of harness.children) if (obj.geometry !== sphere) obj.geometry.dispose()
    harness.clear()
    focus = null
    const points = []
    marks = path.map((k,i) => {
      const p = position(k)
      const button = document.createElement('button')
      const tag = document.createElement('b')
      tag.textContent = i+1
      button.textContent = net.nodes[k].label
      if (k === result.point) button.className = tag.className = 'open'
      const item = document.createElement('li')
      item.append(button)
      $('#wire-path').append(item)
      $('.wire-tags').append(tag)
      const mesh = new Mesh(sphere,style(k === result.point ? 0xff4e36 : 0xffffff))
      mesh.renderOrder = 3
      mesh.position.copy(p)
      harness.add(mesh)
      button.onpointerenter = button.onfocus = button.onclick = () => highlight(i)
      button.onpointerleave = button.onblur = () => highlight(null)
      let tube
      if (i) {
        const e = net.edges[path[i-1]+'>'+k]
        const segment = e.points.map(point)
        const curve = new CatmullRomCurve3(segment)
        const geo = new TubeGeometry(curve,Math.max(12,segment.length*4),e.kind==='internal' ? .003 : .006,8)
        tube = new Mesh(geo,style(result.active ? palette[e.kind] : 0x99a6b7))
        tube.renderOrder = 2
        harness.add(tube)
        points.push(...segment.slice(i>1 ? 1 : 0))
      }
      return {p,mesh,tag,button,tube}
    })
    line = new CatmullRomCurve3(points)
    line.arcLengthDivisions = 1200
    running = result.active && !matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reset) { panel.scrollTop = 0; fit() }
    else draw()
    if (running) frame = requestAnimationFrame(tick)
  }
  route.onchange = () => trace(true)
  key.onchange = fault.onchange = () => trace(false)
  $('#wire-fit').onclick = fit
  $('#wire-car').onclick = e => {
    vehicle.visible = !vehicle.visible
    e.currentTarget.setAttribute('aria-pressed',String(vehicle.visible))
    draw()
  }
  $('#wire-close').onclick = () => modal.close()
  modal.onclose = () => cancelAnimationFrame(frame)
  return () => {
    modal.showModal()
    if (!renderer) {
      renderer = new WebGLRenderer({canvas,alpha:true,antialias:true})
      renderer.setPixelRatio(Math.min(devicePixelRatio,2))
      controls = new OrbitControls(camera,canvas)
      controls.minZoom = .2
      controls.maxZoom = 12
      controls.addEventListener('change',draw)
      new ResizeObserver(resize).observe(canvas)
    }
    resize()
    trace(true)
  }
}
