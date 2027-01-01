// node tests/configurator.mjs [URL] · sin URL usa el HTML portátil y bloquea la red.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const source = new URL(process.argv[2] ?? '../SJ413Q.html', import.meta.url)
const offline = source.protocol === 'file:'
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
const errors = []
const custom = {
  parabrisas: '25', puertas: '51', traseros: '60', tinte: 'ac7144',
  color: '386f54', satinado: '1', polvo: '0', mataburros: '0', parrilla: '0', aletines: '0', suspension: 'd86',
  asientos: 'b66c37', ribetes: 'eee6cd', rines: 'b88751', techo: 'eee6cd', colorAletines: 'c89d64', acabado: 'inox', exploradoras: 'defensa,techo',
}
const ready = mode => '#viewer[data-mode=' + mode + ']:not(.loading)'

// El orden de los parámetros depende del orden en que se accionen los controles.
function sortedUrl(href) {
  const url = new URL(href)
  url.searchParams.sort()
  return url.href
}

async function open(url, mobile = false) {
  const page = await browser.newPage({
    viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
    reducedMotion: 'reduce', isMobile: mobile, hasTouch: mobile,
  })
  page.setDefaultTimeout(45_000)
  page.on('pageerror', error => errors.push(error.message.slice(0, 250)))
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text().slice(0, 250)) })
  if (offline) await page.route(/^https?:/, route => {
    errors.push('Petición externa en la copia portátil')
    return route.abort()
  })
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: { async writeText(value) { window.copiedLink = value } },
    })
  })
  await page.goto(url)
  await page.waitForSelector(ready('car'))
  return page
}

async function status(page, configured) {
  const stock = !configured
  await page.waitForFunction(() => !document.querySelector('#configStatus').textContent.startsWith('Cargando'))
  assert.equal(await page.inputValue('#customPaint'), stock ? '#161b22' : '#' + custom.color)
  assert.equal(await page.inputValue('#windshield'), stock ? '48' : custom.parabrisas)
  assert.equal(await page.inputValue('#sideGlass'), stock ? '64' : custom.puertas)
  assert.equal(await page.inputValue('#rearGlass'), stock ? '77' : custom.traseros)
  assert.equal(await page.textContent('#tintName'), stock ? 'Original' : 'Bronce')
  assert.equal(await page.getAttribute('#satinPaint', 'aria-checked'), String(configured))
  for (const id of ['wheelDust', 'bullbar', 'roofRack', 'pods', 'pillar', 'roofLights']) {
    assert.equal(await page.getAttribute('#' + id, 'aria-checked'), String(stock), id)
  }
  assert.equal(await page.getAttribute('#springs [aria-pressed=true]', 'value'), stock ? 'stock' : 'd86')
  assert.equal(await page.getAttribute('#flares [aria-pressed=true]', 'value'), stock ? 'on' : 'off')
  assert.equal(await page.getAttribute('#bumperFinishes [aria-pressed=true]', 'value'), stock ? 'color' : 'inox')
  assert.equal(await page.locator('#items .item').count(), stock ? 20 : 19)
  for (const selector of ['[data-lamp=pods]', '[data-closeup=pod]', '[data-lamp=roof]', '[data-lamp=pillar]']) {
    assert.equal(await page.isDisabled(selector), configured, selector)
  }
  assert.deepEqual(errors, [])
}

// Comparar solo la zona de render a la derecha del panel, sin los textos de estado.
async function frame(page, name) {
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
  await page.screenshot({ path: '.work/configurador/' + name + '.png' })
  return page.screenshot({ clip: { x: 410, y: 130, width: 930, height: 575 } })
}

try {
  const page = await open(source.href)
  const click = selector => page.locator(selector).click()
  const base = new URL(page.url())
  const expected = new URL(base)
  for (const [key, value] of Object.entries(custom)) expected.searchParams.set(key, value)
  await status(page, false)
  await page.waitForSelector('#viewer.outdoors')
  const outside = await frame(page, 'e2e-exterior')
  await click('#location [value=room]')
  await page.waitForSelector('#viewer:not(.outdoors)')
  assert.ok(!outside.equals(await frame(page, 'e2e-estudio')), 'Debe cambiar la iluminación')
  await click('#location [value=road]')
  await page.waitForSelector('#viewer.outdoors')
  await click('#lamps')
  for (const id of ['pods','roof']) await click('[data-lamp=' + id + ']')
  assert.equal(await page.textContent('#lamps small'), '3')
  await click('#lamp-close')
  await click('#configure')
  assert.ok(await page.isDisabled('#configReset'))
  const black = await frame(page, 'e2e-negro')
  await click('#wheelDust')
  const clean = await frame(page, 'e2e-sin-polvo')
  assert.ok(!black.equals(clean), 'Quitar el polvo debe cambiar las ruedas')
  await click('#satinPaint')
  const satin = await frame(page, 'e2e-satinado')
  assert.ok(!clean.equals(satin), 'El acabado debe cambiar el reflejo')
  await click('#paints [aria-label="Arena"]')
  assert.equal(await page.textContent('#paintName'), 'Arena')
  const painted = await frame(page, 'e2e-arena')
  assert.ok(!satin.equals(painted), 'La pintura debe cambiar el render')
  let previous = painted
  for (const [key, action] of [
    ['rims', '#paints [aria-label=Bronce]'], ['roof', '#paints [aria-label=Marfil]'],
    ['flareColor', '#useBody'], ['bumper', '#bumperFinishes [value=cromo]'],
  ]) {
    await click('#paintTargets [value=' + key + ']')
    await click(action)
    const next = await frame(page, 'e2e-' + key)
    assert.ok(!previous.equals(next), 'Cambio visible en ' + key)
    previous = next
  }
  await click('#bumperFinishes [value=rugoso]')
  const rough = await frame(page, 'e2e-rugoso')
  await click('#bumperFinishes [value=inox]')
  const inox = await frame(page, 'e2e-inox')
  assert.ok(!previous.equals(rough) && !previous.equals(inox) && !rough.equals(inox))
  await click('#paintTargets [value=seats]')
  await click('#focusCabin')
  assert.equal(await page.getAttribute('#focusCabin', 'aria-pressed'), 'true')
  assert.equal(await page.locator('#items .on').count(), 1)
  const vinyl = await frame(page, 'e2e-vinilo')
  await click('#paints [aria-label=Coñac]')
  const seats = await frame(page, 'e2e-asientos')
  assert.ok(!vinyl.equals(seats))
  await click('#seatZones [value=piping]')
  await page.fill('#customPaint', '#' + custom.ribetes)
  assert.ok(!seats.equals(await frame(page, 'e2e-ribetes')))
  await click('#restorePaint')
  assert.equal(await page.textContent('#paintName'), 'Original')
  await click('#paints [aria-label=Marfil]')
  await click('#seatZones [value=seats]')
  assert.equal(await page.inputValue('#customPaint'), '#' + custom.asientos)
  await click('#compare')
  assert.equal(await page.textContent('#paintName'), 'Original')
  await click('#compare')
  assert.equal(await page.inputValue('#customPaint'), '#' + custom.asientos)
  await click('#configPages [aria-controls=glassPanel]')
  assert.equal(await page.locator('#items .off').count(), 0)
  await click('#shadePresets [value=clear]')
  const clear = await frame(page, 'e2e-vidrios-claros')
  await click('#shadePresets [value=dark]')
  assert.ok(!clear.equals(await frame(page, 'e2e-vidrios-oscuros')))
  await click('#shadePresets [value=medium]')
  await page.locator('#sideGlass').press('ArrowRight')
  assert.equal(await page.locator('#shadePresets [aria-pressed=true]').count(), 0)
  const neutral = await frame(page, 'e2e-vidrios')
  await page.fill('#customTint', '#7753be')
  assert.ok(!neutral.equals(await frame(page, 'e2e-tinte')))
  await click('#restoreTint')
  assert.equal(await page.textContent('#tintName'), 'Original')
  assert.equal(await page.inputValue('#sideGlass'), '51')
  await click('#tints [aria-label=Bronce]')
  await click('#configPages [aria-controls=colorsPanel]')
  await click('#paintTargets [value=paint]')
  assert.equal(await page.locator('#items .off').count(), 0)
  await click('#configPages [aria-controls=equipmentPanel]')
  await click('#flares [value=plain]')
  const plain = await frame(page, 'e2e-chapa')
  assert.ok(!plain.equals(inox), 'Los aletines se deben poder retirar')
  await click('#flares [value=off]')
  assert.ok(!plain.equals(await frame(page, 'e2e-sin-aletines')), 'Deben aparecer los orificios')
  await click('#configPages [aria-controls=colorsPanel]')
  await page.fill('#customPaint', '#' + custom.color)
  assert.equal(await page.textContent('#paintName'), '#' + custom.color.toUpperCase())
  await click('#configPages [aria-controls=equipmentPanel]')
  await click('#bullbar')
  assert.ok(await page.isDisabled('[data-lamp=pods]'))
  assert.equal(await page.getAttribute('[data-lamp=pods]', 'aria-pressed'), 'false')
  assert.equal(await page.getAttribute('[data-lamp=roof]', 'aria-pressed'), 'true')
  await click('#roofRack')
  assert.equal(await page.getAttribute('[data-lamp=roof]', 'aria-pressed'), 'false')
  assert.equal(await page.textContent('#lamps small'), '1')
  assert.ok(await page.isDisabled('#pods') && await page.isDisabled('#roofLights'))
  await click('#bullbar')
  await click('#roofRack')
  let mounted = await frame(page, 'e2e-exploradoras')
  for (const [id, channel] of [['pods','pods'], ['pillar','pillar'], ['roofLights','roof']]) {
    await click('#' + id)
    assert.ok(await page.isDisabled('[data-lamp=' + channel + ']'))
    const next = await frame(page, 'e2e-sin-' + channel)
    assert.ok(!mounted.equals(next), 'Se debe desmontar el grupo ' + id)
    mounted = next
  }
  assert.ok(await page.isDisabled('[data-closeup=pod]'))
  if (!offline) assert.equal(new URL(page.url()).searchParams.get('exploradoras'), '0')
  await click('#allSpots')
  assert.equal(await page.locator('#spots [aria-checked=true]').count(), 3)
  await click('#allSpots')
  assert.equal(await page.locator('#spots [aria-checked=true]').count(), 0)
  await click('#bullbar')
  await click('#bullbar')
  assert.equal(await page.getAttribute('#pods', 'aria-checked'), 'false')
  await click('#allSpots')
  await click('#pillar')
  await click('#bullbar')
  await click('#roofRack')
  await click('#springs [value=d86]')
  await status(page, true)
  assert.equal(await page.textContent('#configure small'), '18')
  await click('#focusAxles')
  assert.equal(await page.locator('#items .off').count(), 18)
  assert.match(await page.textContent('#items .on'), /ejes/i)
  await click('#axleViews [value=front]')
  const front = await frame(page, 'e2e-d86-delantero')
  await click('#axleViews [value=rear]')
  const rear = await frame(page, 'e2e-d86-trasero')
  assert.ok(!front.equals(rear))
  await click('#axleViews [value=both]')
  const coils = await frame(page, 'e2e-espirales')
  assert.ok(!rear.equals(coils))
  assert.ok(await page.isHidden('#location'))
  await click('#compare')
  await status(page, false)
  assert.equal(await page.getAttribute('#compare', 'aria-pressed'), 'true')
  assert.equal(await page.getAttribute('#focusAxles', 'aria-pressed'), 'true')
  assert.ok(!coils.equals(await frame(page, 'e2e-ballestas')), 'Los dos montajes deben verse distintos')
  await click('#compare')
  await status(page, true)
  await click('#focusAxles')
  assert.equal(await page.locator('#items .off').count(), 0)
  await page.waitForSelector('#viewer.outdoors')
  await frame(page, 'e2e-personalizado')

  let link = expected.href
  if (offline) {
    assert.ok(await page.isHidden('#shareConfig'))
    assert.equal(page.url(), base.href)
  } else {
    await click('#shareConfig')
    link = await page.evaluate(() => window.copiedLink)
    assert.equal(sortedUrl(link), sortedUrl(expected.href))
    assert.equal(page.url(), link)
  }
  await click('#configClose')
  for (const mode of ['exploded', 'car']) {
    await click('nav [data-mode=' + mode + ']')
    await page.waitForSelector(ready(mode))
    await status(page, true)
    if (mode === 'exploded') {
      await page.locator('#distance').press('End')
      assert.equal(await page.inputValue('#distance'), '100')
      await frame(page, 'e2e-despiece')
    }
  }
  await click('#configure')
  await click('#configReset')
  await status(page, false)
  assert.ok(await page.isDisabled('#compare'))
  assert.equal(page.url(), base.href)
  await page.close()
  console.log('Escritorio · pintura, tapicería, vidrios, accesorios, exploradoras, luces, suspensión, comparación, despiece y restauración')

  // Un contexto nuevo evita que la sesión anterior enmascare errores del enlace.
  const phone = await open(link, true)
  await phone.waitForSelector('#viewer.outdoors')
  await phone.tap('#location [value=room]')
  await phone.waitForSelector('#viewer:not(.outdoors)')
  await phone.tap('#location [value=road]')
  await phone.waitForSelector('#viewer.outdoors')
  await phone.tap('#configure')
  await status(phone, true)
  assert.equal(await phone.textContent('#configure small'), '18')
  assert.ok(await phone.locator('#configPanel').evaluate(panel => panel.scrollWidth <= panel.clientWidth))
  await phone.screenshot({ path: '.work/configurador/e2e-movil.png' })
  for (const [part, key] of [['rims','rines'], ['roof','techo'], ['flareColor','colorAletines']]) {
    await phone.tap('#paintTargets [value=' + part + ']')
    assert.equal(await phone.inputValue('#customPaint'), '#' + custom[key])
  }
  await phone.tap('#mountFlares')
  await phone.tap('#restorePaint')
  assert.equal(await phone.textContent('#paintName'), 'Original')
  await phone.tap('#paintTargets [value=rims]')
  assert.equal(await phone.inputValue('#customPaint'), '#' + custom.rines)
  await phone.tap('#paintTargets [value=seats]')
  assert.equal(await phone.inputValue('#customPaint'), '#' + custom.asientos)
  await phone.tap('#seatZones [value=piping]')
  assert.equal(await phone.inputValue('#customPaint'), '#' + custom.ribetes)
  await phone.tap('#focusCabin')
  assert.equal(await phone.getAttribute('#focusCabin', 'aria-pressed'), 'true')
  assert.ok(await phone.locator('#configPanel').evaluate(panel => panel.scrollWidth <= panel.clientWidth))
  await phone.tap('#focusCabin')
  assert.equal(await phone.getAttribute('#focusCabin', 'aria-pressed'), 'false')
  await phone.tap('#configPages [aria-controls=glassPanel]')
  assert.ok(await phone.locator('#configPanel').evaluate(panel => panel.scrollWidth <= panel.clientWidth))
  assert.equal(await phone.inputValue('#customTint'), '#' + custom.tinte)
  await phone.tap('#restoreGlass')
  assert.equal(await phone.locator('#shadePresets [aria-pressed=true]').getAttribute('value'), 'stock')
  assert.equal(await phone.textContent('#tintName'), 'Original')
  await phone.tap('#configPages [aria-controls=equipmentPanel]')
  await phone.tap('#pillar')
  assert.ok(await phone.isEnabled('[data-lamp=pillar]'))
  await phone.tap('#flares [value=on]')
  assert.equal(await phone.getAttribute('#flares [aria-pressed=true]', 'value'), 'on')
  await phone.tap('#flares [value=plain]')
  assert.equal(await phone.getAttribute('#flares [aria-pressed=true]', 'value'), 'plain')
  await phone.tap('#focusAxles')
  await phone.tap('#axleViews [value=rear]')
  assert.ok(await phone.isVisible('#axleViews'))
  assert.ok(await phone.locator('#configPanel').evaluate(panel => panel.scrollWidth <= panel.clientWidth))
  await phone.tap('#springs [value=stock]')
  assert.equal(await phone.getAttribute('#focusAxles', 'aria-pressed'), 'true')
  await phone.tap('#configReset')
  await status(phone, false)
  await phone.tap('#configClose')
  assert.ok(await phone.isHidden('#configPanel'))
  assert.deepEqual(errors, [])
  console.log('Móvil · configuración por enlace, cabina, ejes y restauración')
} finally {
  await browser.close()
  if (errors.length) console.error(errors)
}
