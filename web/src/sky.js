import { BufferAttribute } from 'three'

// Mapa opcional del SJ armado. Al faltar, se conserva la oclusión de pantalla.
export async function loadSky(url) {
  if (typeof DecompressionStream !== 'function') return
  try {
    const response = await fetch(url)
    if (!response.ok) throw new Error('HTTP ' + response.status)
    return await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  } catch {
    console.warn('Sin mapa de visibilidad, se mantiene la oclusión de pantalla.')
  }
}

export function skyVisibility(model, buffer) {
  const strength = { value: 0 }
  if (!buffer) return strength
  const meshes = []
  let expected = 0
  model.traverse(o => {
    if (!o.isMesh) return
    meshes.push(o)
    expected += o.geometry.attributes.position.count
  })
  let offset = (1 + meshes.length) * 4
  if (buffer.byteLength !== expected + offset) return strength
  const counts = new Uint32Array(buffer, 0, meshes.length + 1)
  if (counts[0] !== meshes.length ||
      meshes.some((m, i) => counts[i + 1] !== m.geometry.attributes.position.count)) return strength

  // Un byte normalizado por vértice, aun en piezas sin coordenadas UV.
  const prepared = new Set()
  for (const mesh of meshes) {
    const geometry = mesh.geometry
    const data = new Uint8Array(buffer, offset, geometry.attributes.position.count)
    offset += data.length
    const material = mesh.material
    if (material.transparent || !material.isMeshStandardMaterial) continue
    geometry.setAttribute('skyView', new BufferAttribute(data, 1, true))
    if (prepared.has(material)) continue
    prepared.add(material)
    const compile = material.onBeforeCompile
    const key = material.customProgramCacheKey()
    material.customProgramCacheKey = () => key + '/sky'
    material.onBeforeCompile = function (shader, renderer) {
      compile.call(this, shader, renderer)
      shader.uniforms.skyStrength = strength
      shader.vertexShader = 'attribute float skyView; varying float vSky;\n' + shader.vertexShader.replace(
        '#include <begin_vertex>', '#include <begin_vertex>\nvSky = skyView * (255. / 252.);')
      shader.fragmentShader = 'uniform float skyStrength; varying float vSky;\n' + shader.fragmentShader.replace(
        '#include <aomap_fragment>', `
          #include <aomap_fragment>
          // Sólo se atenúa la luz indirecta. Conservar el sol, los faros y
          // el reflejo de incidencia rasante incluso en una chapa oscura.
          float openSky = mix(1., vSky, skyStrength);
          reflectedLight.indirectDiffuse *= openSky;
          float cosNV = saturate(dot(geometryNormal, geometryViewDir));
          reflectedLight.indirectSpecular *= computeSpecularOcclusion(cosNV, openSky, material.roughness);
          #ifdef USE_CLEARCOAT
            clearcoatSpecularIndirect *= mix(openSky, 1., .32 * (1. - cosNV));
          #endif
        `)
    }
  }
  return strength
}
