import type { XmlDocument, XmlNode } from './node.ts'
import { encodeAttrValue, encodeText } from './escape.ts'

export function serializeNode(n: XmlNode): string {
  if (n.kind === 'raw') return n.raw
  if (n.kind === 'text') return n.dirty ? encodeText(n.value) : n.raw

  const childOut: string[] = new Array(n.children.length)
  let childrenDirty = n.dirtyStruct
  for (let i = 0; i < n.children.length; i++) {
    const s = serializeNode(n.children[i]!)
    childOut[i] = s
    if (!childrenDirty && s !== n.children[i]!.raw) childrenDirty = true
  }

  let attrsDirty = false
  for (const a of n.attrs) {
    if (a.dirty) {
      attrsDirty = true
      break
    }
  }

  if (!attrsDirty && !childrenDirty) return n.raw

  let s = '<' + n.tag
  for (const a of n.attrs) {
    s +=
      a.ws +
      a.name +
      a.eq +
      a.quote +
      (a.dirty ? encodeAttrValue(a.value, a.quote) : a.rawValue) +
      a.quote
  }
  s += n.openTail
  if (!n.selfClosing) {
    s += childOut.join('')
    s += n.closeRaw
  }
  return s
}

export function serializeDoc(doc: XmlDocument): string {
  let out = ''
  for (const c of doc.children) out += serializeNode(c)
  return out
}
