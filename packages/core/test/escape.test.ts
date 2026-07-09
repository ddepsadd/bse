import { decodeEntities, encodeAttrValue } from '../src/xml/escape.ts'
import { parseXml } from '../src/xml/parse.ts'
import { serializeDoc } from '../src/xml/serialize.ts'
import { setAttr, firstElement } from '../src/xml/node.ts'

let failed = 0
const check = (name: string, ok: boolean, detail = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`)
  if (!ok) failed++
}

{
  check(
    'BUG-1 decodeEntities: &constructor; must stay literal (no Object.prototype leak)',
    decodeEntities('a &constructor; b') === 'a &constructor; b',
    JSON.stringify(decodeEntities('a &constructor; b')),
  )
  check(
    'BUG-1b decodeEntities: &toString; stays literal',
    decodeEntities('&toString;') === '&toString;',
  )
}

{
  let ok = true
  let got = ''
  try {
    got = decodeEntities('&#x110000;')
    ok = got === '&#x110000;'
  } catch (e) {
    ok = false
    got = `THREW: ${(e as Error).message}`
  }
  check('BUG-2 decodeEntities: out-of-range codepoint must not throw, stays literal', ok, got)
  let ok2 = true
  try {
    ok2 = decodeEntities('&#xD800;') === '&#xD800;'
  } catch {
    ok2 = false
  }
  check('BUG-2b decodeEntities: lone surrogate ref stays literal', ok2)
}

{
  const enc = encodeAttrValue('a\nb\tc\rd', '"')
  check(
    'BUG-3 encodeAttrValue: control whitespace must be numeric refs (XML attr normalization)',
    enc === 'a&#10;b&#9;c&#13;d',
    JSON.stringify(enc),
  )
  const doc = parseXml('<root><item name="x" /></root>')
  const item = firstElement(doc, 'root', 'item')!
  setAttr(item, 'name', 'line1\nline2')
  const out = serializeDoc(doc)
  check('BUG-3b roundtrip: newline in edited attr survives reparse', (() => {
    const re = parseXml(out)
    const it2 = firstElement(re, 'root', 'item')!
    return it2.attrs.find(a => a.name === 'name')?.value === 'line1\nline2'
  })(), out)
}

{
  const src = '<a>&quot;x&quot; &#1090;&#1077;&#1089;&#1090;</a>'
  const doc = parseXml(src)
  check('escape: named+numeric entities decode in text', (doc.children[0] as any).children[0].value === '"x" тест')
  check('escape: untouched entities serialize verbatim', serializeDoc(doc) === src)
}

console.log(failed === 0 ? '\nALL PASS' : `\n${failed} FAILED`)
process.exit(failed === 0 ? 0 : 1)
