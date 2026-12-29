import * as THREE from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'

// Z en metros. La proyección puede estar descentrada por los paneles del visor.
const depth = /* glsl */ `
  uniform highp sampler2D zBuffer;
  uniform vec2 inverseRange;
  uniform vec4 lens;
  float distanceAt(ivec2 p) {
    p = clamp(p, ivec2(0), textureSize(zBuffer, 0) - 1);
    float z = texelFetch(zBuffer, p, 0).r;
    return 1. / mix(inverseRange.x, inverseRange.y, 1. - z);
  }
`

const occlusion = depth + /* glsl */ `
  uniform mat4 toWorld;
  uniform sampler2D colorBuffer;
  uniform bool exterior;
  vec3 positionAt(ivec2 p) {
    vec2 ray = (vec2(p) + .5) * lens.xy + lens.zw;
    return vec3(ray, -1.) * distanceAt(p);
  }

  // Elegir la pendiente que mejor predice la profundidad del centro evita
  // inclinar la normal hacia el fondo en el perfil de los guardabarros.
  vec3 tangentAt(ivec2 p, ivec2 stepPx, vec3 center) {
    vec3 a = positionAt(p + stepPx) - center;
    vec3 b = center - positionAt(p - stepPx);
    float errorA = abs(center.z + 2.*a.z + distanceAt(p + 2*stepPx));
    float errorB = abs(center.z - 2.*b.z + distanceAt(p - 2*stepPx));
    return errorA < errorB ? a : b;
  }

  void main() {
    ivec2 p = ivec2(gl_FragCoord.xy);
    vec3 center = positionAt(p);
    gl_FragColor = vec4(0.);
    if (-center.z * inverseRange.x >= .9999) return;

    vec3 dx = tangentAt(p, ivec2(1,0), center);
    vec3 dy = tangentAt(p, ivec2(0,1), center);
    vec3 normal = normalize(cross(dx, dy));

    // Espiral de ángulo áureo, rotada por píxel. Concentrar muestras en los
    // primeros milímetros y atenuar por distancia 3D, incluso al acercarse.
    float pixel = -center.z * lens.y;
    float radius = min(.24, 84. * pixel);
    float jitter = fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
    vec2 dir = vec2(cos(6.283185 * jitter), sin(6.283185 * jitter));
    float occ = 0.;
    const int taps = 24;
    for (int i = 0; i < taps; i++) {
      float t = (float(i) + jitter) / float(taps);
      ivec2 q = p + ivec2(round(dir * (1. + t*t * radius / pixel)));
      vec3 v = positionAt(q) - center;
      float d2 = dot(v, v);
      float cosine = dot(normal, v) * inversesqrt(max(d2, 1e-12));
      occ += max(cosine - .08, 0.) * max(1. - d2 / (radius * radius), 0.);
      dir = mat2(-.737369, .675490, -.675490, -.737369) * dir;
    }
    gl_FragColor.r = occ / float(taps);
    if (exterior) {
      // La luz del cielo apenas llega bajo la chapa, incluso si el larguero
      // que la tapa queda fuera de la imagen o detrás de la superficie visible.
      vec3 world = (toWorld * vec4(center, 1.)).xyz;
      float chassis = (1. - smoothstep(.40, .69, abs(world.z))) *
                      (1. - smoothstep(.14, .34, world.y)) *
                      (1. - smoothstep(1.37, 1.69, abs(world.x - 1.02)));
      gl_FragColor.r += .19 * chassis;
      vec3 color = texelFetch(colorBuffer, p, 0).rgb;
      gl_FragColor.g = smoothstep(.74, .94, dot(color, vec3(.21, .72, .07)));
    }
  }
`

// Filtrar sólo la oclusión, sin difuminar la pintura, los reflejos o el alfa.
const composite = depth + /* glsl */ `
  uniform bool exterior;
  uniform sampler2D colorBuffer;
  uniform sampler2D contact;
  void main() {
    ivec2 p = ivec2(gl_FragCoord.xy);
    gl_FragColor = texelFetch(colorBuffer, p, 0);
    if (exterior) {
      vec2 uv = gl_FragCoord.xy / vec2(textureSize(colorBuffer, 0)) - .5;
      float noise = fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5;
      // Difusión óptica en dos escalas alrededor de luces y brillos intensos.
      float glow = .19 * textureLod(contact, uv + .5, 2.5).g +
                   .16 * textureLod(contact, uv + .5, 4.5).g;
      gl_FragColor.rgb += glow * (1. - gl_FragColor.rgb);
      gl_FragColor.rgb *= (1. - .34 * dot(uv, uv));
      gl_FragColor.rgb += noise * .015;
    }
    float z = distanceAt(p);
    if (z * inverseRange.x >= .9999) return;
    float weight = 0., sum = 0.;
    for (int y = -1; y <= 1; y++) {
      for (int x = -1; x <= 1; x++) {
        ivec2 q = clamp(p + ivec2(x,y), ivec2(0), textureSize(contact, 0) - 1);
        float dz = (distanceAt(q) - z) / (2.5 * z * lens.y);
        float w = max(1. - dz*dz, 0.) / float(1 + x*x + y*y);
        sum += texelFetch(contact, q, 0).r * w;
        weight += w;
      }
    }
    float light = max(gl_FragColor.r, max(gl_FragColor.g, gl_FragColor.b));
    float diffuse = 1. - .70 * smoothstep(.76, 1., light);
    gl_FragColor.rgb *= 1. - min(.54, 1.78 * sum / weight) * diffuse * gl_FragColor.a;
  }
`

export function ambientContact(renderer) {
  const size = new THREE.Vector2()
  const viewport = new THREE.Vector4()
  const color = new THREE.WebGLRenderTarget(1, 1, {
    samples: Math.min(4, renderer.capabilities.maxSamples),
    depthTexture: new THREE.DepthTexture(1, 1),
    colorSpace: renderer.outputColorSpace,
    internalFormat: 'RGBA8',
  })
  // En Three r180 esta marca conserva el tone mapping y el espacio de salida
  // del canvas en el propio material, antes de mezclar los vidrios y el suelo.
  color.isXRRenderTarget = true
  const contact = new THREE.WebGLRenderTarget(1, 1, {
    format: THREE.RGFormat, depthBuffer: false,
    generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter,
  })
  const uniforms = {
    zBuffer: { value: color.depthTexture },
    colorBuffer: { value: color.texture },
    exterior: { value: false },
    toWorld: { value: null },
    inverseRange: { value: new THREE.Vector2() },
    lens: { value: new THREE.Vector4() },
  }
  const material = (fragmentShader, textures = {}) => new THREE.ShaderMaterial({
    vertexShader: 'void main(){ gl_Position = vec4(position, 1.); }',
    fragmentShader, uniforms: { ...uniforms, ...textures },
    toneMapped: false, depthTest: false, depthWrite: false, blending: THREE.NoBlending,
  })
  const estimate = material(occlusion)
  const finish = material(composite, {
    contact: { value: contact.texture },
  })
  const quad = new FullScreenQuad(estimate)
  let disabled = false

  function dispose() {
    color.dispose()
    contact.dispose()
    estimate.dispose()
    finish.dispose()
    quad.dispose()
  }

  function bind(target, w, h) {
    const resize = target.width !== w || target.height !== h
    target.setSize(w, h)
    if (target === color) target.viewport.copy(viewport)
    renderer.setRenderTarget(target)
    const gl = renderer.getContext()
    if (resize && gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
      throw new Error('Framebuffer incompleto')
    }
  }

  function render(scene, camera, exterior = false) {
    uniforms.exterior.value = exterior
    uniforms.toWorld.value = camera.matrixWorld
    const { x: w, y: h } = renderer.getDrawingBufferSize(size)
    renderer.getCurrentViewport(viewport)
    if (disabled || !camera.isPerspectiveCamera || renderer.getRenderTarget() ||
        renderer.clippingPlanes.length || renderer.getScissorTest() || !renderer.autoClear ||
        viewport.x || viewport.y || viewport.z < w || viewport.w < h ||
        !w || !h || w > renderer.capabilities.maxTextureSize || h > renderer.capabilities.maxTextureSize) {
      return renderer.render(scene, camera)
    }

    // Con DPR fraccionario, setViewport redondea y setRenderTarget trunca.
    // Conservar la misma proyección al detener la cámara.
    const rounded = viewport.z !== w || viewport.w !== h
    const proj = camera.projectionMatrix.elements
    uniforms.lens.value.set(2/(proj[0]*viewport.z), 2/(proj[5]*viewport.w), (proj[8]-1)/proj[0], (proj[9]-1)/proj[5])
    uniforms.inverseRange.value.set(1/camera.far, 1/camera.near)
    try {
      bind(color, w, h)
      renderer.render(scene, camera)
      bind(contact, w, h)
      quad.material = estimate
      quad.render(renderer)
      renderer.setRenderTarget(null)
      if (rounded) renderer.setViewport(renderer.getViewport(viewport))
      quad.material = finish
      quad.render(renderer)
    } catch (error) {
      renderer.setRenderTarget(null)
      if (rounded) renderer.setViewport(renderer.getViewport(viewport))
      disabled = true
      dispose()
      console.warn('Oclusión ambiental no disponible', error)
      renderer.render(scene, camera)
    }
  }
  return { render, dispose }
}
