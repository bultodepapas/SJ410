// Verificación independiente del contenido del árbol que se va a publicar.
import { createReadStream } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { createZstdDecompress } from 'node:zlib'
import assert from 'node:assert/strict'

const paths=execFileSync('git',['ls-files','-z'],{encoding:'utf8'}).split('\0').filter(Boolean)
const excluded=/^(privado|references\/R34|\.work)\/|\.(pdf|jpe?g|webp|heic|avif)$/i
assert.deepEqual(paths.filter(p=>excluded.test(p)),[])
const formats=[
  Buffer.from('89504e470d0a1a0a','hex'), // PNG
  Buffer.from('ffd8ffe0','hex'), Buffer.from('ffd8ffe1','hex'), // JPEG
  Buffer.from('data:image/'),Buffer.from('GIF89a'),Buffer.from('WEBPVP8'),
]
for (const file of paths.filter(p=>p.endsWith('.blend'))) {
  const reader=createReadStream(file).pipe(createZstdDecompress())
  let tail=Buffer.alloc(0), length=0
  for await (const piece of reader) {
    const bytes=Buffer.concat([tail,piece])
    if (!length) assert.equal(bytes.toString('ascii',0,7),'BLENDER')
    length+=piece.length
    for (const signature of formats) {
      assert.ok(!bytes.includes(signature),file+' contiene una posible imagen '+signature.toString('hex'))
    }
    tail=bytes.subarray(-32)
  }
  assert.ok(tail.includes(Buffer.from('ENDB')),file)
  console.log(file,length,'bytes descomprimidos, sin firmas de imagen')
}
