import {
  BackSide, FrontSide, IncrementWrapStencilOp, DecrementWrapStencilOp, NotEqualStencilFunc,
  MeshBasicMaterial, Mesh, PlaneGeometry, ShaderMaterial, Vector3, Plane, Matrix4,
} from 'three'

// Contar entradas y salidas detrás del plano. El saldo de un volumen cortado
// es distinto de cero. Los agujeros pasantes conservan el fondo del estudio.
function counter(side, op) {
  return new MeshBasicMaterial({
    side, colorWrite: false, depthWrite: false, depthTest: false,
    stencilWrite: true, stencilZPass: op,
  })
}

export function hatching(renderer, scene, camera, grid) {
  const back = counter(BackSide, IncrementWrapStencilOp)
  const front = counter(FrontSide, DecrementWrapStencilOp)
  const cap = new Mesh(new PlaneGeometry(36, 36), new ShaderMaterial({
    stencilWrite: true, stencilFunc: NotEqualStencilFunc,
    transparent: true, depthWrite: false,
    vertexShader: 'void main(){ gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `
      void main(){
        float stripe = mod(gl_FragCoord.x + gl_FragCoord.y, 9.);
        float ink = 1. - smoothstep(.6,1.8,abs(stripe - 4.5));
        gl_FragColor = mix(vec4(1.,.73,.46,.70),vec4(.65,.19,.06,.85),ink);
      }
    `,
  }))
  const axis = new Vector3(0, 0, 1)
  const local = new Plane(), inverse = new Matrix4()
  return active => {
    const planes = renderer.clippingPlanes
    // En franja solo hay que rellenar la cara orientada hacia la cámara.
    const plane = planes.find(p => p.distanceToPoint(camera.position) < 0)
    if (!plane) return
    const visible = grid.visible
    grid.visible = false
    const skip = []
    active.traverseVisible(mesh => {
      if (!mesh.isMesh || mesh.children.length) return
      if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox()
      local.copy(plane).applyMatrix4(inverse.copy(mesh.matrixWorld).invert())
      if (!local.intersectsBox(mesh.geometry.boundingBox)) {
        mesh.visible = false
        skip.push(mesh)
      }
    })
    try {
      renderer.autoClear = false
      renderer.clippingPlanes = [plane]
      for (const material of [back, front]) {
        scene.overrideMaterial = material
        renderer.render(scene, camera)
      }
      plane.coplanarPoint(cap.position)
      cap.quaternion.setFromUnitVectors(axis, plane.normal.clone().negate())
      renderer.clippingPlanes = []
      renderer.render(cap, camera)
    } finally {
      scene.overrideMaterial = null
      renderer.clippingPlanes = planes
      renderer.autoClear = true
      for (const mesh of skip) mesh.visible = true
      grid.visible = visible
    }
  }
}
