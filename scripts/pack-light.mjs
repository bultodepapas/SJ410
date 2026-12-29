// Empaquetar dos texturas de GPU a partir de los recursos CC0 de Poly Haven.
// node scripts/pack-light.mjs red_hill_curve_2k.hdr asphalt_01_diff_1k.jpg asphalt_01_nor_gl_1k.png
import { readFile, writeFile } from 'node:fs/promises'
import { crc32, deflateSync } from 'node:zlib'
import { chromium } from 'playwright'
import { FloatType } from 'three'
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js'
import assert from 'node:assert/strict'

const [file, diffuse, normals] = process.argv.slice(2)
const raw = await readFile(file)
const hdr = new HDRLoader().setDataType(FloatType).parse(raw.buffer.slice(raw.byteOffset, raw.byteOffset+raw.byteLength))
assert.equal(hdr.width, 2048)
assert.equal(hdr.height, 1024)
// El sol se reconstruye como fuente direccional. El resto de la iluminación
// se divide por dos y se codifica con curva sRGB antes de cuantizar.
const rgba = new Uint8ClampedArray(hdr.data.length)
for (let i = 0; i < rgba.length; i++) {
  const v = hdr.data[i] * .5
  rgba[i] = i % 4 === 3 ? 255 : 255 * (v < .0031308 ? 12.92*v : 1.055*Math.pow(v, 1/2.4) - .055)
}

// Codificar RGB sin canal alfa. El filtro Sub comprime la diferencia entre
// píxeles vecinos. Las normales se almacenan como datos sin perfil de color.
function png(width, height, pixels, steps) {
  const chunk = (name, data = Buffer.alloc(0)) => {
    const result = Buffer.alloc(data.length + 12)
    result.writeUInt32BE(data.length)
    result.write(name, 4)
    result.set(data, 8)
    result.writeUInt32BE(crc32(result.subarray(4, -4)), result.length - 4)
    return result
  }
  const header = Buffer.alloc(13)
  header.writeUInt32BE(width)
  header.writeUInt32BE(height, 4)
  header.set([8, 2], 8)
  const stride = width * 3 + 1
  const scan = Buffer.alloc(height * stride)
  for (let y = 0; y < height; y++) {
    const prev = [0, 0, 0]
    let dest = y * stride
    scan[dest++] = 1
    for (let x = 0; x < width; x++) {
      for (let c = 0; c < 3; c++) {
        const value = pixels[(y * width + x) * 4 + c]
        const channel = Math.min(255, Math.round(value / steps[c]) * steps[c])
        scan[dest++] = channel - prev[c]
        prev[c] = channel
      }
    }
  }
  return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'), chunk('IHDR', header),
    chunk('IDAT', deflateSync(scan, { level: 9 })), chunk('IEND')])
}

const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage()
  let pavement
  await page.route('http://pack.test/**', route => {
    const name = new URL(route.request().url()).pathname
    if (name === '/') return route.fulfill({ body: '<!doctype html>', contentType: 'text/html' })
    if (name === '/result') {
      pavement = route.request().postDataBuffer()
      return route.fulfill({ body: 'ok' })
    }
    return route.fulfill({ path: name === '/diff' ? diffuse : normals })
  })
  await page.goto('http://pack.test/')
  await page.evaluate(async () => {
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    canvas.width = canvas.height = 1024
    async function pixels(url) {
      const image = new Image()
      image.src = url
      await image.decode()
      if (image.width !== 1024 || image.height !== 1024) throw new Error('Textura inesperada')
      ctx.drawImage(image, 0, 0)
      return ctx.getImageData(0, 0, 1024, 1024)
    }
    const { data: color } = await pixels('/diff')
    const road = await pixels('/normal')
    // RG conserva la pendiente en espacio tangente y B la luminosidad.
    for (let i = 0; i < color.length; i += 4) {
      road.data[i+2] = color[i]*.21 + color[i+1]*.72 + color[i+2]*.07
    }
    await fetch('/result', { method: 'POST', body: road.data })
  })
  assert.equal(pavement.length, 1024*1024*4)
  await writeFile('web/public/light/red_hill_2k.png', png(2048, 1024, rgba, [2, 1, 2]))
  await writeFile('web/public/light/pavement.png', png(1024, 1024, pavement, [8, 8, 2]))
} finally {
  await browser.close()
}
