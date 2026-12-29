import * as THREE from 'three'

// El panel central del R67 sube unos 18 mm por metro hacia las bisagras.
// Una cámara especular ve sólo el marco, el vidrio y la parte alta de la
// cabina. Las piezas comparten la geometría y sus estados con la vista real.
const normal = new THREE.Vector3(-.018, 1, 0).normalize()
const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(normal, new THREE.Vector3(0, .757, 0))
const layer = 1
const reflected = new WeakMap()

export function prepareHood(model, satin) {
  const bonnet = model.children.find(g => g.userData.id === 'hood')
  if (!bonnet) return
  const uniforms = {
    mirrorView: { value: new THREE.Matrix4() },
    mirrorImage: { value: null },
    mirrorWeight: { value: 0 },
  }
  reflected.set(model, { bonnet, uniforms, satin })
  for (const group of model.children) {
    const upper = ['roof', 'rack', 'left', 'right', 'cabin'].includes(group.userData.id)
    group.traverse(mesh => {
      if (!mesh.isMesh || (!upper && mesh.parent.name !== 'body_screen')) return
      const geo = mesh.geometry
      if (!geo.boundingBox) geo.computeBoundingBox()
      if (geo.boundingBox.max.y >= 7600) mesh.layers.enable(layer)
    })
  }
  return uniforms
}

export function hoodMirror(renderer, scene, key, rim) {
  const virtual = new THREE.PerspectiveCamera()
  const look = new THREE.Vector3()
  virtual.layers.set(layer)
  key.layers.enable(layer)
  rim.layers.enable(layer)
  let target

  return function capture(model, camera, full) {
    const state = reflected.get(model)
    if (!state) return
    const { bonnet, uniforms, satin } = state
    uniforms.mirrorWeight.value = 0
    if (!full || satin.value || !bonnet.visible || bonnet.rotation.z !== 0 ||
        camera.position.x > .5 || plane.distanceToPoint(camera.position) < .015) return
    target ??= new THREE.WebGLRenderTarget(512, 384, {
      type: renderer.extensions.has('EXT_color_buffer_float') ? THREE.HalfFloatType : THREE.UnsignedByteType,
      generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter,
    })
    camera.updateMatrixWorld()
    virtual.position.copy(camera.position).addScaledVector(normal, -2 * plane.distanceToPoint(camera.position))
    virtual.up.set(0, 1, 0).applyQuaternion(camera.quaternion).reflect(normal)
    virtual.lookAt(camera.getWorldDirection(look).reflect(normal).add(virtual.position))
    virtual.projectionMatrix.copy(camera.projectionMatrix)
    virtual.projectionMatrix.elements[8] *= -1
    virtual.updateMatrixWorld()
    uniforms.mirrorView.value.multiplyMatrices(virtual.projectionMatrix, virtual.matrixWorldInverse)
    const saved = renderer.shadowMap.enabled
    try {
      renderer.shadowMap.enabled = false
      renderer.setRenderTarget(target)
      renderer.render(scene, virtual)
    } finally {
      renderer.setRenderTarget(null)
      renderer.shadowMap.enabled = saved
    }
    uniforms.mirrorImage.value = target.texture
    uniforms.mirrorWeight.value = 1
  }
}

// Usar la normal local de cada nervadura para proyectar el rayo en el
// parabrisas. El color lineal premultiplicado sustituye el cielo ocluido.
export const hoodReflection = /* glsl */ `
  if (mirrorWeight > .0) {
    vec3 ray = inverseTransformDirection(reflect(-geometryViewDir, geometryClearcoatNormal), viewMatrix);
    vec3 world = cameraPosition - vViewPosition * mat3(viewMatrix);
    vec3 localNormal = inverseTransformDirection(geometryClearcoatNormal, viewMatrix);
    if (localNormal.y > .9 && ray.x > .04 && ray.y > 0.) {
      float t = (.59 - world.x) / ray.x;
      vec4 p = mirrorView * vec4(world + ray * t, 1.);
      vec2 uv = p.xy / p.w * .5 + .5;
      if (p.w > .0 && all(greaterThan(uv, vec2(0.))) && all(lessThan(uv, vec2(1.)))) {
        vec4 mirror = textureLod(mirrorImage, uv, .72);
        vec3 covered = clearcoatSpecularIndirect * mirror.a;
        outgoingLight += (mirror.rgb * Fcc - covered) * material.clearcoat;
        outgoingLight = max(outgoingLight, vec3(0.));
      }
    }
  }
`
