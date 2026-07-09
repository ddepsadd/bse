import type { XmlAttr, XmlDocument, XmlElement, XmlNode } from './node.ts'
import { decodeEntities } from './escape.ts'

const WS = /\s/
const NAME = /[^\s=/>]+/y
const EQ = /\s*=\s*/y

export function parseXml(src: string): XmlDocument {
  const doc: XmlDocument = { children: [], source: src }
  const stack: XmlElement[] = []
  let p = 0

  const push = (n: XmlNode) => {
    const parent = stack[stack.length - 1] ?? null
    n.parent = parent
    ;(parent ? parent.children : doc.children).push(n)
  }

  const rawUntil = (marker: string, from: number): number => {
    const i = src.indexOf(marker, from)
    if (i < 0) throw new Error(`xml: unterminated construct at ${from}`)
    return i + marker.length
  }

  while (p < src.length) {
    if (src[p] !== '<') {
      let e = src.indexOf('<', p)
      if (e < 0) e = src.length
      const raw = src.slice(p, e)
      push({ kind: 'text', raw, value: decodeEntities(raw), dirty: false, parent: null })
      p = e
      continue
    }

    if (src.startsWith('<!--', p)) {
      const e = rawUntil('-->', p + 4)
      push({ kind: 'raw', raw: src.slice(p, e), parent: null })
      p = e
      continue
    }
    if (src.startsWith('<![CDATA[', p)) {
      const e = rawUntil(']]>', p + 9)
      push({ kind: 'raw', raw: src.slice(p, e), parent: null })
      p = e
      continue
    }
    if (src[p + 1] === '?' || src[p + 1] === '!') {
      const e = rawUntil('>', p + 1)
      push({ kind: 'raw', raw: src.slice(p, e), parent: null })
      p = e
      continue
    }

    if (src[p + 1] === '/') {
      const e = rawUntil('>', p + 2)
      const el = stack.pop()
      if (!el) throw new Error(`xml: unmatched closing tag at ${p}`)
      const closeName = src.slice(p + 2, e - 1).trim()
      if (closeName !== el.tag) {
        throw new Error(`xml: mismatched </${closeName}> for <${el.tag}> at ${p}`)
      }
      el.closeRaw = src.slice(p, e)
      el.raw = src.slice(el.start, e)
      p = e
      continue
    }

    const start = p
    p += 1
    NAME.lastIndex = p
    const nm = NAME.exec(src)
    if (!nm || nm.index !== p) throw new Error(`xml: bad tag name at ${p}`)
    const tag = nm[0]
    p += tag.length

    const el: XmlElement = {
      kind: 'element',
      tag,
      attrs: [],
      openTail: '',
      selfClosing: false,
      children: [],
      closeRaw: '',
      raw: '',
      start,
      dirtyStruct: false,
      parent: null,
    }

    for (;;) {
      const wsStart = p
      while (p < src.length && WS.test(src[p]!)) p++
      if (p >= src.length) throw new Error(`xml: unterminated open tag <${tag}> at ${start}`)

      if (src[p] === '>') {
        el.openTail = src.slice(wsStart, p + 1)
        p += 1
        push(el)
        stack.push(el)
        break
      }
      if (src[p] === '/' && src[p + 1] === '>') {
        el.openTail = src.slice(wsStart, p + 2)
        el.selfClosing = true
        el.raw = src.slice(start, p + 2)
        p += 2
        push(el)
        break
      }

      const ws = src.slice(wsStart, p)
      NAME.lastIndex = p
      const am = NAME.exec(src)
      if (!am || am.index !== p) throw new Error(`xml: bad attribute in <${tag}> at ${p}`)
      const aname = am[0]
      p += aname.length

      EQ.lastIndex = p
      const em = EQ.exec(src)
      if (!em || em.index !== p) {
        throw new Error(`xml: attribute "${aname}" without value in <${tag}> at ${p}`)
      }
      const eq = em[0]
      p += eq.length

      const quote = src[p]
      if (quote !== '"' && quote !== "'") {
        throw new Error(`xml: unquoted attribute "${aname}" in <${tag}> at ${p}`)
      }
      p += 1
      const vEnd = src.indexOf(quote, p)
      if (vEnd < 0) throw new Error(`xml: unterminated attribute "${aname}" in <${tag}>`)
      const rawValue = src.slice(p, vEnd)
      p = vEnd + 1

      const attr: XmlAttr = {
        ws,
        name: aname,
        eq,
        quote,
        rawValue,
        value: decodeEntities(rawValue),
        dirty: false,
      }
      el.attrs.push(attr)
    }
  }

  if (stack.length > 0) {
    throw new Error(`xml: unclosed element <${stack[stack.length - 1]!.tag}>`)
  }
  return doc
}
