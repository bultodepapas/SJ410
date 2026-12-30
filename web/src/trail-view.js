import { PerspectiveCamera, Vector3 } from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { trailRig } from './trail-rig.js'
import { radius, sample, wrap, wheelbase } from './trail-motion.js'

const vec = (...args) => new Vector3(...args)
const ground = vec(1,-.36,0)

// Se conserva intacta la cámara del visor. Las cámaras de puente miran hacia
// la rueda izquierda desde abajo. Se pueden orbitar, incluso en pausa.
export function trailView({vehicle, road, scene, renderer, lighting, invalidate}) {
  const camera = new PerspectiveCamera(41,1,.009,95)
  const canvas = renderer.domElement
  const orbit = new OrbitControls(camera,canvas)
  orbit.enablePan = false
  orbit.enableDamping = true
  orbit.dampingFactor = .17
  orbit.rotateSpeed = .59
  orbit.addEventListener('change',invalidate)
  const rig = trailRig(vehicle)
  const body = vehicle.scene
  const focus = vec(), offset = vec()
  const driver = vec(1.095,1.08,.338)
  const look = vec()
  let last, batches = 0, lastAspect
  scene.add(road)

  function render(distance, shot, mask, changed) {
    let preset = shot !== last
    const cabin = shot === 'driver', axle = shot==='front' || shot==='rear'
    const width = canvas.clientWidth, height = canvas.clientHeight
    const aspect = width/height
    if (preset || aspect!==lastAspect) {
      preset = true
      lastAspect = aspect
      // Reservar la franja superior y el mando de reproducción en pantallas verticales.
      camera.aspect = aspect
      camera.fov = cabin ? 74 : axle ? 67 : 38
      camera.setViewOffset(width,height,0,width<=760 && height>width ? 26 : height<500 ? 15 : 25,width,height)
      orbit.minDistance = cabin ? .01 : axle ? .075 : 1.1
      orbit.maxDistance = cabin ? .01 : axle ? 3.6 : 13
      orbit.enableZoom = !cabin
      orbit.minPolarAngle = cabin ? .42 : .08
      orbit.maxPolarAngle = cabin ? 2.38 : axle ? 2.6 : 1.69
      last = shot
      changed = true
    }
    if (!preset && orbit.update()) changed = true
    if (!changed) return
    if (batches !== vehicle.index.batches.size) {
      rig.bind()
      batches = vehicle.index.batches.size
    }
    const state = sample(distance,vehicle.configuration.springs==='d79')
    rig.pose(distance,state)
    body.updateMatrixWorld(true)
    const middle = (state.front+state.rear)/2
    if (cabin) {
      focus.copy(driver).applyMatrix4(body.matrixWorld)
      offset.set(1,.20,.09).normalize().multiplyScalar(.01)
    } else if (axle) {
      const rear = shot==='rear'
      const x = rear ? wheelbase : 0
      focus.set(x,(rear ? state.rear : state.front)+.12,.365)
      if (rear) offset.set(.56,-.16,-.28)
      else offset.set(.35,.18,-.58)
    } else {
      focus.set(1,.48+middle*.55,0)
      const wide = shot==='side'
      const d = Math.max(wide ? 5.25 : 5.95, (wide ? 6.5 : 5.8)/aspect, height<500 ? 7.8 : 0)
      offset.set(...(wide ? [0,.15,1] : shot==='follow' ? [1,.39,.38] : [-1,.31,.84])).normalize().multiplyScalar(d)
    }
    if (preset) {
      orbit.enableDamping = false
      orbit.update()
      orbit.enableDamping = true
      camera.position.copy(focus).add(offset)
    } else camera.position.add(look.subVectors(focus,orbit.target))
    orbit.target.copy(focus)
    orbit.update()
    if (cabin) {
      // Aplicar el cabeceo y parte del balanceo después del control de mirada.
      camera.quaternion.premultiply(body.quaternion)
    }
    const angle = wrap(distance)/radius
    road.rotation.y = angle
    lighting.light(true,true,ground,camera,true,angle)
    rig.draw(mask,()=>renderer.render(scene,camera))
    return state
  }
  return {
    render,
    close() {
      orbit.dispose()
      scene.remove(road)
      rig.reset()
    },
  }
}
