import { readFileSync } from 'node:fs'
import { nodeCodec } from '../src/container/codec.node.ts'
import { bytesEqual, writeArchive, readArchive } from '../src/container/archive.ts'
import { loadSave, packSave } from '../src/save.ts'
import { firstElement, getAttr, setAttr } from '../src/xml/node.ts'
import { serializeDoc } from '../src/xml/serialize.ts'
import { fixtureSavePath } from './fixture.ts'

const savePath = process.argv[2] ?? fixtureSavePath()

let failed = 0
function check(name: string, ok: boolean, detail = '') {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`)
  if (!ok) failed++
}

const saveBytes = new Uint8Array(readFileSync(savePath))

{
  const container = await nodeCodec.gunzip(saveBytes)
  const entries = readArchive(container)
  check(
    'container: parse consumes all bytes and re-serializes byte-identical',
    bytesEqual(writeArchive(entries), container),
    `${entries.length} entries: ${entries.map(e => e.name).join(', ')}`,
  )
}

const loaded = await loadSave(saveBytes, nodeCodec)
check('loadSave: built-in self-test passed (container + XML lossless)', true)

{
  const again = serializeDoc(loaded.doc)
  check(
    'xml: no-op serialize === source (strict string identity)',
    again === loaded.gamesessionSource,
    `${again.length} chars`,
  )
}

{
  const cs = firstElement(loaded.doc, 'Gamesession', 'MultiPlayerCampaign', 'campaignsettings')
  check('model: campaignsettings found', cs !== undefined)
  const before = getAttr(cs!, 'WorldHostility')
  check('model: WorldHostility readable', before === 'Medium', `value=${before}`)

  setAttr(cs!, 'WorldHostility', 'High')
  const mutated = serializeDoc(loaded.doc)
  const expected = loaded.gamesessionSource.replace(
    'WorldHostility="Medium"',
    'WorldHostility="High"',
  )
  check(
    'mutation: diff is exactly the edited attribute, all else byte-identical',
    mutated === expected,
  )

  const packed = await packSave(loaded, nodeCodec)
  const reloaded = await loadSave(packed, nodeCodec)
  const cs2 = firstElement(reloaded.doc, 'Gamesession', 'MultiPlayerCampaign', 'campaignsettings')
  check(
    'repack: packed save reloads and edit survived',
    getAttr(cs2!, 'WorldHostility') === 'High',
  )

  const subsBefore = loaded.entries.filter(e => e.name !== 'gamesession.xml')
  const subsAfter = reloaded.entries.filter(e => e.name !== 'gamesession.xml')
  check(
    'repack: .sub entries passed through byte-identical',
    subsBefore.length === subsAfter.length &&
      subsBefore.every((e, i) => e.name === subsAfter[i]!.name && bytesEqual(e.data, subsAfter[i]!.data)),
  )

  setAttr(cs2!, 'WorldHostility', 'Medium')
  const restored = serializeDoc(reloaded.doc)
  check(
    'mutation: reverting the edit restores the original XML byte-for-byte',
    restored === loaded.gamesessionSource,
  )
}

{
  const enc = new TextEncoder().encode(loaded.gamesessionSource)
  check(
    'encoding: UTF-8 re-encode of source === original entry bytes (BOM preserved)',
    bytesEqual(enc, loaded.entries[loaded.gamesessionIndex]!.data),
  )
}

console.log(failed === 0 ? '\nALL PASS' : `\n${failed} FAILED`)
process.exit(failed === 0 ? 0 : 1)
