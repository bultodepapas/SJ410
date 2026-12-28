// Desde la raíz del repo: node .../medir.mjs [archivo.glb] [id] [fotograma de herrajes]
import { readFile } from 'node:fs/promises'
import { AnimationMixer, Box3, LoadingManager, LoopOnce, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'

const xyz = vector => vector.toArray().map(value => Number(value.toFixed(6)))

async function medir(archivo = 'web/public/model/sj413q.glb', filtro, fotograma) {
  const bytes = await readFile(archivo)
  if (bytes.length < 20 || bytes.toString('ascii', 0, 4) !== 'glTF' ||
      bytes.readUInt32LE(4) !== 2 || bytes.readUInt32LE(8) !== bytes.length) {
    throw new Error('Se esperaba un GLB 2.0 completo')
  }
  const manager = new LoadingManager().setURLModifier(() => {
    throw new Error('Se requieren recursos integrados en el GLB')
  })
  const loader = new GLTFLoader(manager).setMeshoptDecoder(MeshoptDecoder)
  const { scene, parser, animations } = await loader.parseAsync(
    bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length), '',
  )
  const grupos = scene.children
  const carro = grupos.every(g => typeof g.userData.id === 'string' && Number.isInteger(g.userData.parts))
  const clave = carro ? 'id' : 'group'
  const ids = grupos.map(g => g.userData[clave])
  if (!ids.length || ids.some(id => typeof id !== 'string' || !id) || new Set(ids).size !== ids.length) {
    throw new Error('Faltan identificadores únicos de sistemas o herrajes del SJ413Q')
  }
  if (filtro !== undefined && !ids.includes(filtro)) {
    throw new Error(`ID desconocido «${filtro}». Disponibles: ${ids.join(', ')}`)
  }
  let pose = 'Inicial'
  if (fotograma !== undefined) {
    const frame = Number(fotograma)
    if (carro || !Number.isInteger(frame) || frame < 1 || frame > 66) {
      throw new Error('Solo el banco de herrajes admite fotogramas enteros de 1 a 66')
    }
    const [clip] = animations
    if (animations.length !== 1 || !clip.validate() || Math.abs(clip.duration - 65 / 24) > 1e-5) {
      throw new Error('Se esperaba el clip único R34 de F1 a F66 a 24 fps')
    }
    const mixer = new AnimationMixer(scene)
    const action = mixer.clipAction(clip).setLoop(LoopOnce, 1).play()
    action.clampWhenFinished = true
    mixer.setTime(Math.min(clip.duration, (frame - 1) / 24))
    pose = `F${frame}`
  }
  scene.updateMatrixWorld(true)

  function resumen(objeto, detalle = false) {
    const mallas = new Set(), materiales = new Set(), piezas = []
    let instancias = 0, triangulos = 0
    objeto.traverse(o => {
      if (!o.isMesh) return
      // Three.js separa las primitivas de una malla y puede reutilizar geometría.
      mallas.add(parser.associations.get(o).meshes)
      materiales.add(o.material)
      instancias++
      triangulos += (o.geometry.index ?? o.geometry.attributes.position).count / 3
      if (detalle && !carro) {
        piezas.push({
          blender: o.userData.name, pieza: o.userData.part, material: o.material.name,
          // Conservar la precisión del clip al restar dos poses de un herraje pequeño.
          origen_m: o.getWorldPosition(new Vector3()).toArray(),
        })
      }
    })
    const caja = new Box3().setFromObject(objeto, true)
    const dimensiones = caja.getSize(new Vector3())
    if (caja.isEmpty() || !dimensiones.toArray().every(Number.isFinite)) {
      throw new Error(`Geometría vacía o inválida en ${objeto.name || archivo}`)
    }
    return {
      centro_m: xyz(caja.getCenter(new Vector3())), dimensiones_m: xyz(dimensiones),
      mallas_gltf_distintas: mallas.size, mallas_three: instancias, triangulos,
      materiales: materiales.size,
      nombres_materiales: detalle ? [...materiales].map(m => m.name).sort() : undefined,
      piezas: piezas.length ? piezas : undefined,
    }
  }
  return {
    archivo, bytes: bytes.length, pose, ejes: 'glTF XYZ, Y arriba',
    totales_archivo: {
      grupos: grupos.length,
      objetos_r34: carro ? grupos.reduce((n, g) => n + g.userData.parts, 0) : undefined,
      ...resumen(scene),
    },
    grupos: grupos.filter(g => filtro === undefined || g.userData[clave] === filtro).map(g => {
      const { label, parts, offset, pivot, angle } = g.userData
      return {
        id: g.userData[clave], nombre: label, objetos_r34: parts, desplazamiento_m: offset,
        origen_m: xyz(g.getWorldPosition(new Vector3())), pivote_m: pivot, giro_rad: angle,
        ...resumen(g, filtro !== undefined),
      }
    }),
  }
}

try {
  if (process.argv.length > 5) throw new Error('Uso: node medir.mjs [archivo.glb] [id] [fotograma]')
  console.log(JSON.stringify(await medir(...process.argv.slice(2)), null, 2))
} catch (error) {
  console.error('No se pudo medir el modelo.', error.message)
  process.exitCode = 1
}
