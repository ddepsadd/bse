import { readFileSync } from 'node:fs'
import { nodeCodec } from '../src/container/codec.node.ts'
import { loadSave } from '../src/save.ts'
import { parseXml } from '../src/xml/parse.ts'
import { serializeDoc } from '../src/xml/serialize.ts'
import { compareDocs, validateChanges } from '../src/model/diff.ts'
import { rescaleConnectionDifficulty } from '../src/model/mapOps.ts'
import { walk, getAttr, removeAttr, firstElement } from '../src/xml/node.ts'
import { fixtureSavePath } from './fixture.ts'

const savePath = process.argv[2] ?? fixtureSavePath()
let failed = 0
const check = (name: string, ok: boolean, detail = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`)
  if (!ok) failed++
}

const loaded = await loadSave(new Uint8Array(readFileSync(savePath)), nodeCodec)
const baseline = parseXml(loaded.gamesessionSource)

{
  const edited = loaded.gamesessionSource
    .replace('WorldHostility="Medium"', 'WorldHostility="Hellish"')
    .replace('<Wallet balance="2684" rewarddistribution="0" />', '<Wallet balance="777" />')
  const doc = parseXml(edited)
  const rec = compareDocs(baseline, doc)
  check('compare: raw-edit produces exactly 3 records', rec.length === 3, JSON.stringify(rec.map(r => `${r.kind}:${r.attr || r.path.split('/').pop()}`)))
  const wh = rec.find(r => r.attr === 'WorldHostility')
  check('compare: attr change old/new', wh?.kind === 'attr' && wh.oldValue === 'Medium' && wh.newValue === 'Hellish')
  const rem = rec.find(r => r.kind === 'attr-removed')
  check('compare: removed attr detected', rem?.attr === 'rewarddistribution' && rem.oldValue === '0')
  check('compare: validateChanges runs over records without el for removed', validateChanges(rec).length === 0)
}

{
  const src2 = loaded.gamesessionSource.replace('<pets />', '<pets /><pets />')
  const rec = compareDocs(baseline, parseXml(src2))
  check('compare: element addition detected', rec.some(r => r.kind === 'element-added' && r.path.includes('pets')))
}

{
  const doc = parseXml(loaded.gamesessionSource)
  const gs = firstElement(doc, 'Gamesession')!
  removeAttr(gs, 'savetime')
  const rec = compareDocs(baseline, doc)
  check('compare: tree-side attr removal detected', rec.some(r => r.kind === 'attr-removed' && r.attr === 'savetime'))
  check('compare: serialization still valid after removal', (() => {
    const out = serializeDoc(doc)
    return parseXml(out) !== null && !out.includes('savetime')
  })())
}

{
  const doc = parseXml(loaded.gamesessionSource)
  const before: number[] = []
  for (const el of walk(doc)) {
    if (el.tag === 'connection') {
      const d = getAttr(el, 'difficulty')
      if (d !== undefined) before.push(Number(d))
    }
  }
  const res = rescaleConnectionDifficulty(doc, 1.6)
  check('rescale: touched most connections', res.changed > 100, `changed=${res.changed} clampedHigh=${res.clampedHigh}`)
  const after: number[] = []
  for (const el of walk(doc)) {
    if (el.tag === 'connection') {
      const d = getAttr(el, 'difficulty')
      if (d !== undefined) after.push(Number(d))
    }
  }
  const ok = before.every((b, i) => {
    const expect = Math.min(100, Math.max(0, Math.round(b * 1.6 * 100) / 100))
    return Math.abs(after[i]! - expect) < 1e-9
  })
  check('rescale: every value = clamp(round2(x*1.6))', ok, `${before.length} connections`)
  check('rescale: no float junk in output', [...walk(doc)].every(el => {
    if (el.tag !== 'connection') return true
    const d = getAttr(el, 'difficulty')
    return d === undefined || !/\d{5,}$/.test(d.split('.')[1] ?? '')
  }))
  const rt = serializeDoc(doc)
  check('rescale: document reparses cleanly', parseXml(rt).children.length > 0)
}

{
  const edited = loaded.gamesessionSource.replace('WorldHostility="Medium"', 'WorldHostility="High"')
  const rebased = { ...loaded, doc: parseXml(edited) }
  const { packSave } = await import('../src/save.ts')
  const packed = await packSave(rebased, nodeCodec)
  const re = await loadSave(packed, nodeCodec)
  const ok = re.gamesessionSource === edited
  console.log(`${ok ? 'PASS' : 'FAIL'}  raw-rebase: edited text → pack → reload === edited text exactly`)
  if (!ok) failed++
}

console.log(failed === 0 ? '\nALL PASS' : `\n${failed} FAILED`)
process.exit(failed === 0 ? 0 : 1)
