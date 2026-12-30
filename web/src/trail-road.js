import * as T from 'three'
import {length, profile, radius, tire, wheelbase} from './trail-motion.js'

// Rocky Trail, Poly Haven, CC0. https://polyhaven.com/a/rocky_trail
export function trailRoad(asset, invalidate) {
  const root = new T.Group()
  root.position.set(wheelbase/2,0,-radius)
  const loader = new T.TextureLoader()
  function surface(name) {
    const tex = loader.load(asset('light/'+name+'.png'),invalidate)
    tex.wrapS = tex.wrapT = T.RepeatWrapping
    tex.anisotropy = 4
    return tex
  }
  const map = surface('trail'), normalMap = surface('trail-normal')
  map.colorSpace = T.SRGBColorSpace
  const material = new T.MeshStandardMaterial({map,normalMap,normalScale:new T.Vector2(.68,.68),
    vertexColors:true, roughness:1, envMapIntensity:.14})
  // Oclusión suave en la propia malla irregular. Las huellas se mueven
  // bajo los cuatro puntos de apoyo y no flotan al cambiar la pendiente.
  material.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec2 trackXZ;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\n trackXZ=(modelMatrix*vec4(transformed,1.)).xz;')
    shader.fragmentShader = 'varying vec2 trackXZ;\n'+shader.fragmentShader.replace(
      '#include <color_fragment>', `#include <color_fragment>
      vec2 p = abs(trackXZ - vec2(1.015,0.));
      vec2 pad = (p-vec2(1.015,.61))/vec2(.235,.138);
      vec2 chassis = max(p-vec2(1.1,.39),0.) / vec2(.57,.45);
      diffuseColor.rgb *= (1.-.89*exp(-dot(pad,pad))) * (1.-.57*exp(-dot(chassis,chassis)));`)
  }
  const rail = [-radius,-10,-8,-7,-6,-5,-4.2,-3.8,-3.5,-3.2,-3,-2.8,-2.6,-2.4,-2.2,-2]
  for (let i=-24;i<=24;i++) rail.push(i*.08)
  rail.push(2,2.2,2.4,2.6,2.8,3,3.2,3.5,3.8,4.2,5,6,7,8,10,13,16,20,26,35,45)
  const segments = 1200, cols = rail.length
  const geo = new T.BufferGeometry()
  const vertices = [], colors = [], uv = [], triangles = []
  const point = new T.Vector3()
  function place(s,z) {
    const a = s/radius
    return point.set(-Math.sin(a)*(radius+z),profile(s,z),Math.cos(a)*(radius+z))
  }
  let seed = 1984
  const random = () => (seed = seed*16807%2147483647)/2147483647
  for (let i=0;i<=segments;i++) {
    const s = i*length/segments
    for (let j=0;j<cols;j++) {
      const z = rail[j], bank = Math.abs(z)
      const p = place(s,z)
      if (bank>6) p.y += Math.min(1,(bank-6)/4) * (.35+.25*Math.cos(s*2*Math.PI/42)+.16*Math.sin(s*2*Math.PI/12))
      if (bank>10) p.y = T.MathUtils.lerp(p.y,-tire,Math.min(1,(bank-10)/3))
      if (z>13) p.y -= (z-13)*.1
      vertices.push(p.x,p.y,p.z)
      const track = Math.exp(-32*(bank-.64+.024*Math.sin(2*s))**2)
      const fade = T.MathUtils.smoothstep(bank,1.3,3.2)
      const hollow = T.MathUtils.clamp((-.395-p.y)*7,0,.6)
      const tint = (.86+.095*Math.sin(3*z+s)+.12*random())*(1-.38*track)*(1-hollow)
      colors.push(tint*(1.22-fade*.66),tint*(1.06-fade*.38),tint*(.9-fade*.54))
      uv.push(p.x/2.6,p.z/2.6)
      if (i<segments && j<cols-1) {
        const a = i*cols+j
        triangles.push(a,a+cols,a+1,a+1,a+cols,a+cols+1)
      }
    }
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(triangles)
  geo.computeVertexNormals()
  const road = new T.Mesh(geo,material)
  road.receiveShadow = true
  root.add(road)

  // Mojones bicolores, grava en los bordes y macollas en el talud. Cada familia
  // se dibuja con una sola llamada y conserva su posición al repetir la vuelta.
  function populate(shape,n,plant) {
    const instances = new T.InstancedMesh(shape,new T.MeshStandardMaterial({roughness:1,envMapIntensity:.09,side:T.DoubleSide}),n)
    const item = new T.Object3D()
    for(let i=0;i<n;i++) {
      const color = plant(item,i)
      item.updateMatrix()
      instances.setMatrixAt(i,item.matrix)
      instances.setColorAt(i,new T.Color(color))
    }
    root.add(instances)
    return instances
  }
  const side = () => random()>.5 ? 1 : -1
  populate(new T.DodecahedronGeometry(1),1700,o=>{
    const z = side()*(1.06+random()**2*4.8)
    o.position.copy(place(random()*length,z))
    const r = (.015+random()**3*.13)*Math.min(1,Math.abs(z)-.92)
    o.scale.set(r*1.7,r*.72,r)
    o.rotation.set(random(),random()*6,random())
    return [0x837769,0xa08f7e,0x91816b,0x61574e][Math.floor(random()*4)]
  })
  const tuft = new T.BufferGeometry(), blades = []
  for(let i=0;i<11;i++) {
    const a = i*2.4, x = Math.sin(a), z = Math.cos(a)
    blades.push(.1*x,0,.1*z,.1*x+.08*z,0,.1*z-.08*x,x*.56,.36+.64*random(),z*.56)
  }
  tuft.setAttribute('position',new T.Float32BufferAttribute(blades,3))
  tuft.computeVertexNormals()
  populate(tuft,3600,o=>{
    o.position.copy(place(random()*length,side()*(1.55+random()*4.45)))
    o.position.y -= .025
    o.scale.setScalar(.07+.42*random()**2)
    o.rotation.y = random()*6
    return [0x847535,0xb69b52,0x656023,0x8f793d][Math.floor(random()*4)]
  })
  const post = new T.BoxGeometry(.069,1,.058)
  for(const [base,height,tint] of [[0,.49,0xece1c4],[.49,.095,0x242320],[.585,.12,0xff6014]]) {
    populate(post,24,(o,i)=>{
      const s = Math.floor(i/2)*7
      o.position.copy(place(s,(i%2?1:-1)*1.91))
      o.position.y += base+height/2
      o.scale.y = height
      o.rotation.y = -s/radius
      return tint
    })
  }
  return root
}
