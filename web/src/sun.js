import { ShadowMaterial } from 'three'

// PCSS sobre el asfalto. Con una luz direccional, la separación entre la
// pieza y su sombra se mide directamente en el eje Z del mapa ortográfico.
export function sunShadow(camera) {
  const mat = new ShadowMaterial({ color: 0x091328, opacity: .43, depthWrite: false })
  mat.onBeforeCompile = shader => {
    shader.uniforms.solarScale = { value: (camera.far - camera.near) * .012 / (camera.right - camera.left) }
    shader.fragmentShader = shader.fragmentShader.replace('#include <shadowmask_pars_fragment>', `
      uniform float solarScale;
      float getShadowMask() {
        #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
          vec3 coord = vDirectionalShadowCoord[0].xyz / vDirectionalShadowCoord[0].w;
          if (any(lessThan(coord, vec3(0.))) || any(greaterThan(coord, vec3(1.)))) return 1.;
          float receiver = coord.z + directionalLightShadows[0].shadowBias;
          float pixel = 1. / directionalLightShadows[0].shadowMapSize.x;
          float angle = 6.2831853 * fract(52.982 * fract(dot(floor(coord.xy / pixel), vec2(.06711056,.00583715))));
          vec2 rot = vec2(cos(angle), sin(angle));
          const mat2 turn = mat2(-.737369, .675490, -.675490, -.737369);
          float hits = 0., separation = 0.;
          for (int i = 0; i < 12; i++) {
            vec2 uv = coord.xy + rot * .007 * sqrt(float(i) / 12.);
            float dz = receiver - unpackRGBAToDepth(texture2D(directionalShadowMap[0], uv));
            if (dz > 0.) {
              separation += dz;
              hits += 1.;
            }
            rot = turn * rot;
          }
          if (hits == 0.) return 1.;
          float radius = clamp(solarScale * separation / hits, pixel * 1.25, .007);
          float lit = 0.;
          for (int i = 0; i < 24; i++) {
            vec2 uv = coord.xy + rot * radius * sqrt((float(i) + .5) / 24.);
            lit += texture2DCompare(directionalShadowMap[0], uv, receiver);
            rot = turn * rot;
          }
          return lit / 24.;
        #else
          return 1.;
        #endif
      }
    `)
  }
  return mat
}
