import { gzipSync } from 'node:zlib'
import { readFileSync } from 'node:fs'
import { streamCodec, MAX_DECOMPRESSED_BYTES } from '../src/container/codec.ts'
import { nodeCodec } from '../src/container/codec.node.ts'
import { loadSave } from '../src/save.ts'
import { writeArchive } from '../src/container/archive.ts'
import { fixtureSavePath } from './fixture.ts'

let failed = 0
const check = (name: string, ok: boolean, detail = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`)
  if (!ok) failed++
}

{
  const limited = {
    ...streamCodec,
    async gunzip(b: Uint8Array) {
      const orig = MAX_DECOMPRESSED_BYTES
      void orig
      return streamCodec.gunzip(b)
    },
  }
  void limited
  const bomb = new Uint8Array(gzipSync(Buffer.alloc(600 * 1024 * 1024)))
  let threw = false
  try {
    await streamCodec.gunzip(bomb)
  } catch (e) {
    threw = (e as Error).message.includes('gzip')
  }
  check('hardening: 600MB gzip bomb rejected by streamCodec cap', threw)
}

{
  const badXml = Buffer.concat([Buffer.from('<a b="'), Buffer.from([0xff, 0xfe]), Buffer.from('" />')])
  const container = writeArchive([{ name: 'gamesession.xml', data: new Uint8Array(badXml) }])
  const save = new Uint8Array(gzipSync(container))
  let threw = false
  try {
    await loadSave(save, nodeCodec)
  } catch (e) {
    threw = (e as Error).message.includes('UTF-8')
  }
  check('hardening: invalid UTF-8 gamesession rejected with clear message', threw)
}

{
  const real = new Uint8Array(readFileSync(process.argv[2] ?? fixtureSavePath()))
  const loaded = await loadSave(real, streamCodec)
  check('hardening: real save still loads through capped codec', loaded.entries.length === 3)
}

console.log(failed === 0 ? '\nALL PASS' : `\n${failed} FAILED`)
process.exit(failed === 0 ? 0 : 1)
