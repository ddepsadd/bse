import { readFileSync } from 'node:fs'
import { nodeCodec } from '../src/container/codec.node.ts'
import { loadSave } from '../src/save.ts'
import { firstElement, getAttr, setAttr } from '../src/xml/node.ts'
import { serializeDoc } from '../src/xml/serialize.ts'
import { lookupSchema } from '../src/model/schema.ts'
import { readMetadata, setMetadata } from '../src/model/metadata.ts'
import { compareDocs } from '../src/model/diff.ts'
import { parseXml } from '../src/xml/parse.ts'
import { validateDoc } from '../src/validate/validate.ts'
import { fixtureSavePath } from './fixture.ts'

const savePath = process.argv[2] ?? fixtureSavePath()

let failed = 0
const check = (name: string, ok: boolean, detail = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`)
  if (!ok) failed++
}

const loaded = await loadSave(new Uint8Array(readFileSync(savePath)), nodeCodec)
const cs = firstElement(loaded.doc, 'Gamesession', 'MultiPlayerCampaign', 'campaignsettings')!

{
  const s = lookupSchema(cs, 'WorldHostility')
  check(
    'schema: WorldHostility resolves to enum with warning',
    s?.type.kind === 'enum' && s.type.values.length === 4 && !!s.warning,
  )
  const d = lookupSchema(firstElement(loaded.doc, 'Gamesession')!, 'version')
  check('schema: Gamesession@version flagged danger', d?.danger === true)
  const skill = [...loaded.doc.children]
  check(
    'schema: suffix lookup works for deep skill@level',
    (() => {
      let found = false
      const job = firstElement(loaded.doc, 'Gamesession', 'MultiPlayerCampaign')
      void job
      void skill
      for (const el of (function* g() {
        yield* (function* w(p: any): any {
          for (const c of p.children) if (c.kind === 'element') { yield c; yield* w(c) }
        })(loaded.doc)
      })()) {
        if (el.tag === 'skill') {
          found = lookupSchema(el, 'level')?.type.kind === 'float'
          break
        }
      }
      return found
    })(),
  )
}

{
  const meta = readMetadata(loaded.doc)
  check('metadata: 27 entries read', meta.length === 27, `got ${meta.length}`)
  const rep = meta.find(m => m.key === 'reputation.faction.coalition')
  check(
    'metadata: coalition reputation typed Single = 57',
    rep?.type === 'System.Single' && rep.value === 57,
  )
  const flag = meta.find(m => m.type === 'System.Boolean')
  check('metadata: at least one Boolean entry', flag !== undefined, flag?.key ?? '')

  setMetadata(rep!, -100)
  check('metadata: write encodes Single', getAttr(rep!.el, 'value') === '-100')
}

{
  setAttr(cs, 'WorldHostility', 'Hellish')
  const wallet = firstElement(loaded.doc, 'Gamesession', 'MultiPlayerCampaign', 'Wallet')!
  setAttr(wallet, 'balance', '999999')

  const baseline = parseXml(loaded.gamesessionSource)
  const diff = compareDocs(baseline, loaded.doc)
  check('diff: exactly 3 change records', diff.length === 3, JSON.stringify(diff.map(d => `${d.path}@${d.attr}`)))
  const wh = diff.find(d => d.attr === 'WorldHostility')
  check('diff: old value preserved', wh?.oldValue === 'Medium' && wh.newValue === 'Hellish')
  const bal = diff.find(d => d.attr === 'balance')
  check('diff: wallet balance old=2684', bal?.oldValue === '2684' && bal.newValue === '999999')
}

{
  setAttr(cs, 'MaxMissionCount', '99')
  const gs = firstElement(loaded.doc, 'Gamesession')!
  setAttr(gs, 'version', '9.9.9.9')
  const issues = validateDoc(loaded.doc)
  check(
    'validate: out-of-range int caught',
    issues.some(i => i.attr === 'MaxMissionCount' && i.severity === 'semantic'),
  )
  check(
    'validate: danger field flagged',
    issues.some(i => i.attr === 'version' && i.severity === 'danger'),
  )
  check('validate: valid enum not flagged', !issues.some(i => i.attr === 'WorldHostility'))
}

{
  const out = serializeDoc(loaded.doc)
  let expected = loaded.gamesessionSource
    .replace('WorldHostility="Medium"', 'WorldHostility="Hellish"')
    .replace('<Wallet balance="2684"', '<Wallet balance="999999"')
    .replace('MaxMissionCount="2"', 'MaxMissionCount="99"')
    .replace('reputation.faction.coalition" value="57"', 'reputation.faction.coalition" value="-100"')
    .replace('ismultiplayer="true" version="1.13.4.0"', 'ismultiplayer="true" version="9.9.9.9"')
  check('serialize: all model edits land surgically, rest byte-identical', out === expected)
}

console.log(failed === 0 ? '\nALL PASS' : `\n${failed} FAILED`)
process.exit(failed === 0 ? 0 : 1)
