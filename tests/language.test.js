import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { translate } from '../web/src/language.js'
import messages from '../web/src/messages.json' with { type: 'json' }
import help from '../web/src/help.json' with { type: 'json' }
import net from '../web/src/red.json' with { type: 'json' }

test('Los dos idiomas cubren la ayuda, los circuitos y los controles traducibles', () => {
  const html = readFileSync(new URL('../web/index.html', import.meta.url), 'utf8')
  const keys = [...html.matchAll(/<p data-help="([^"]+)">/g)].map(match => match[1])
  assert.deepEqual(keys.sort(), Object.keys(help).sort())
  for (const [source, pair] of Object.entries(messages)) {
    assert.equal(pair.length, 2)
    assert.ok(pair.every(value => value.trim().length > 0), source)
    assert.equal(translate(source, 'es'), source)
  }
  for (const lang of ['en', 'ja']) {
    for (const key of keys) assert.ok(help[key][lang].length > 15)
    for (const route of net.routes) assert.notEqual(translate(route.note, lang), route.note)
    for (const match of html.matchAll(/(?:title|aria-label)="([^"]+)"/g)) {
      assert.notEqual(translate(match[1], lang), match[1], match[1])
    }
  }
})

test('Avisos dinámicos, unidades y nombres de piezas', () => {
  assert.equal(translate('Ocultar Ejes y suspensión', 'en'), 'Hide Axles and suspension')
  assert.equal(translate('Aislar Puerta izquierda', 'ja'), '左ドアを単独表示')
  assert.equal(translate('Corte · 32%', 'ja'), '断面 · 32%')
  assert.equal(translate('Giro del ventilador  360°', 'en'), 'Fan rotation 360°')
  assert.equal(translate('SJ413Q', 'ja'), 'SJ413Q')
})
