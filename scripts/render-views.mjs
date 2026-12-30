// Ejecutar desde la raíz con Playwright y Chrome instalados: node scripts/render-views.mjs
import { createRequire } from 'node:module'
import { mkdir, writeFile } from 'node:fs/promises'
const { chromium } = createRequire(import.meta.url)('playwright')
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage()
  // Resolver los módulos locales sin iniciar otro servidor ni cargar la interfaz.
  await page.route('**/*', route => {
    const path = new URL(route.request().url()).pathname
    if (path === '/') return route.fulfill({
      contentType: 'text/html',
      body: '<script type="importmap">{"imports":{"three":"/three/build/three.module.js","three/addons/":"/three/examples/jsm/"}}</script>',
    })
    if (path.startsWith('/src/')) return route.fulfill({ path: 'web' + path })
    if (path === '/sky.bin') return route.fulfill({ path: 'web/public/light/sky.bin' })
    if (path === '/sj413q.glb') return route.fulfill({ path: 'web/public/model/sj413q.glb' })
    if (path === '/aletines.glb') return route.fulfill({ path: 'web/public/model/aletines.glb' })
    if (path.startsWith('/three/')) return route.fulfill({ path: 'node_modules' + path })
    return route.abort()
  })
  await page.goto('http://localhost/')
  const images = await page.evaluate(async () => {
    const THREE = await import('three')
    const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js')
    const { MeshoptDecoder } = await import('three/addons/libs/meshopt_decoder.module.js')
    const { RoomEnvironment } = await import('three/addons/environments/RoomEnvironment.js')
    const { cameras } = await import('/src/cameras.js')
    const { vehicleFinish } = await import('/src/photography.js')
    const { loadSky } = await import('/src/sky.js')
    const { mountFlares } = await import('/src/flares.js')
    const { indexVehicle } = await import('/src/pieces.js')
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    const { scene: model } = await loader.loadAsync('/sj413q.glb')
    const sky = await loadSky('/sky.bin')
    if (!sky) throw new Error('No se pudo leer la visibilidad del cielo')
    vehicleFinish(model, sky).pose(true, 0)
    const arches = await loader.loadAsync('/aletines.glb')
    mountFlares({ scene: model, index: indexVehicle(model) }, arches.scene)({ flares: 'on' })
    const scene = new THREE.Scene()
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    renderer.setSize(640, 360)
    // Misma luz de estudio que el visor, sin rejilla ni plano de sombra.
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.04
    const env = new RoomEnvironment()
    const pmrem = new THREE.PMREMGenerator(renderer)
    scene.environment = pmrem.fromScene(env, .035).texture
    scene.environmentIntensity = .86
    env.dispose()
    pmrem.dispose()
    const key = new THREE.DirectionalLight(0xfff8ee, 2.4)
    key.position.set(-3, 5, 2.5)
    const rim = new THREE.DirectionalLight(0xd0e4ff, 2)
    rim.position.set(2, 3, -4)
    scene.add(model, key, rim)
    model.updateMatrixWorld(true)
    const canvas = document.createElement('canvas')
    canvas.width = 320
    canvas.height = 180
    const ctx = canvas.getContext('2d')
    ctx.imageSmoothingQuality = 'high'
    return cameras.map(([name, view]) => {
      const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, .01, 25)
      camera.position.set(...view).setLength(12)
      camera.lookAt(0, 0, 0)
      camera.updateMatrixWorld()
      // Medir la silueta en coordenadas de cámara, incluidos espejos y defensas.
      const box = new THREE.Box3()
      const point = new THREE.Vector3()
      model.traverseVisible(mesh => {
        if (!mesh.isMesh) return
        const matrix = new THREE.Matrix4().multiplyMatrices(camera.matrixWorldInverse, mesh.matrixWorld)
        const positions = mesh.geometry.attributes.position
        for (let i = 0; i < positions.count; i++) {
          box.expandByPoint(point.fromBufferAttribute(positions, i).applyMatrix4(matrix))
        }
      })
      const center = box.getCenter(new THREE.Vector3())
      const size = box.getSize(new THREE.Vector3())
      const aspect = canvas.width / canvas.height
      const half = Math.max(size.y, size.x / aspect) * .525
      camera.left = center.x - half * aspect
      camera.right = center.x + half * aspect
      camera.top = center.y + half
      camera.bottom = center.y - half
      camera.updateProjectionMatrix()
      renderer.render(scene, camera)
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      ctx.drawImage(renderer.domElement, 0, 0, canvas.width, canvas.height)
      return { name, png: canvas.toDataURL().split(',')[1] }
    })
  })
  await mkdir('web/public/views', { recursive: true })
  for (const [i, { name, png }] of images.entries()) {
    const target = 'web/public/views/' + i + '.png'
    await writeFile(target, Buffer.from(png, 'base64'))
    console.log(name, target)
  }
} finally {
  await browser.close()
}
