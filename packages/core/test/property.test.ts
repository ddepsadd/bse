import { readFileSync } from 'node:fs'
import { nodeCodec } from '../src/container/codec.node.ts'
import { loadSave } from '../src/save.ts'
import { parseXml } from '../src/xml/parse.ts'
import { serializeDoc } from '../src/xml/serialize.ts'
import { walk, setAttr, getAttr, type XmlElement } from '../src/xml/node.ts'
import { fixtureSavePath } from './fixture.ts'

const savePath = process.argv[2] ?? fixtureSavePath()
const ITER = Number(process.argv[3] ?? 50)

let seed = 0xdeadbeef
const rnd = () => {
  seed ^= seed << 13
  seed ^= seed >>> 17
  seed ^= seed << 5
  seed >>>= 0
  return seed / 0xffffffff
}
const pick = <T>(a: T[]): T => a[Math.floor(rnd() * a.length)]!

const NASTY = [
  '0',
  '99.9',
  'True',
  'False',
  'Hellish',
  'a & b <c> "quoted" \'apo\'',
  'кириллица и & спецсимволы <>',
  '',
  '   spaces   ',
  '1e-7',
  '&amp;already&lt;encoded',
]

const saveBytes = new Uint8Array(readFileSync(savePath))
const loaded = await loadSave(saveBytes, nodeCodec)

const all: XmlElement[] = [...walk(loaded.doc)].filter(e => e.attrs.length > 0)
console.log(`elements with attrs: ${all.length}, running ${ITER} random-edit rounds`)

let failed = 0
for (let round = 0; round < ITER; round++) {
  const doc = parseXml(loaded.gamesessionSource)
  const els = [...walk(doc)].filter(e => e.attrs.length > 0)

  const edits: Array<{ el: XmlElement; name: string; value: string }> = []
  const editCount = 1 + Math.floor(rnd() * 8)
  for (let i = 0; i < editCount; i++) {
    const el = pick(els)
    const useExisting = rnd() < 0.7 && el.attrs.length > 0
    const name = useExisting ? pick(el.attrs).name : `newattr${Math.floor(rnd() * 1000)}`
    const value = pick(NASTY)
    setAttr(el, name, value)
    edits.push({ el, name, value })
  }

  const out = serializeDoc(doc)
  let reparsed
  try {
    reparsed = parseXml(out)
  } catch (e) {
    console.log(`FAIL round ${round}: reparse threw: ${(e as Error).message}`)
    failed++
    continue
  }

  const els2 = [...walk(reparsed)]
  for (const ed of edits) {
    const idxIn = [...walk(doc)].indexOf(ed.el)
    const el2 = els2[idxIn]
    const got = el2 ? getAttr(el2, ed.name) : undefined
    const want = getAttr(ed.el, ed.name)
    if (got !== want) {
      console.log(
        `FAIL round ${round}: <${ed.el.tag} ${ed.name}> want ${JSON.stringify(want)} got ${JSON.stringify(got)}`,
      )
      failed++
    }
  }
}

console.log(failed === 0 ? 'ALL PASS' : `${failed} FAILED`)
process.exit(failed === 0 ? 0 : 1)
