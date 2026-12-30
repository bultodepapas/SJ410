// Empaquetar después de vite build. Incluye las mallas y la luz de exterior.
// Las fotos y los archivos de referencia de Drive quedan fuera del HTML.
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const read = path => readFileSync(join('web/dist', path))
const data = (path, mime) => 'data:' + mime + ';base64,' + read(path).toString('base64')
const assets = {}
assets['model/aletines.glb'] = data('model/aletines.glb', 'model/gltf-binary')
for (const name of ['trail', 'trail-normal']) {
  const path = 'light/' + name + '.png'
  assets[path] = data(path, 'image/png')
}
assets['light/sky.bin'] = data('light/sky.bin', 'application/octet-stream')
assets['light/pavement.png'] = data('light/pavement.png', 'image/png')
assets['light/red_hill_2k.png'] = data('light/red_hill_2k.png', 'image/png')
for (let n = 0; n < 5; n++) {
  const path = 'views/' + n + '.png'
  assets[path] = data(path, 'image/png')
}
for (const file of ['sj413q', 'espirales', 'parts', 'internals', 'starter', 'thread', 'wipers', 'oil', 'air', 'cooling', 'fender', 'piston', 'combustion', 'escape', 'alternador', 'engine', 'caja64', 'axles', 'chain', 'freewheel', 'frenos68']) {
  const path = 'model/' + file + '.glb'
  assets[path] = data(path, 'model/gltf-binary')
}

const page = read('index.html').toString()
  .replaceAll('./sj410.svg', () => data('sj410.svg', 'image/svg+xml'))
  .replace(/<link rel="stylesheet"[^>]* href="([^"]+)">/, (_, path) => {
    const css = read(path).toString().replace(/url\(\.\/([\w.-]+\.woff2)\)/g,
      (_, file) => 'url(' + data('assets/' + file, 'font/woff2') + ')')
    return '<style>' + css + '</style>'
  })
  .replace(/<script type="module"[^>]* src="([^"]+)"><\/script>/, (_, path) => {
    const code = read(path).toString().replaceAll('</script', '<\\/script')
    return '<script type="module">' + code + '</script>'
  })
  .replace('</body>', () => '<script type="application/json" id="embedded">' + JSON.stringify(assets) + '</script></body>')

if (page.includes('./assets/') || !page.includes('<style>') || !page.includes('<script type="module">')) {
  throw new Error('Faltan recursos por integrar en el HTML portátil')
}
writeFileSync('SJ413Q.html', page)
console.log('SJ413Q.html · ' + (Buffer.byteLength(page) / 1e6).toFixed(1) + ' MB')
