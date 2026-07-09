export interface XmlAttr {
  ws: string
  name: string
  eq: string
  quote: '"' | "'"
  rawValue: string
  value: string
  dirty: boolean
  added?: boolean
}

export interface XmlElement {
  kind: 'element'
  tag: string
  attrs: XmlAttr[]
  openTail: string
  selfClosing: boolean
  children: XmlNode[]
  closeRaw: string
  raw: string
  start: number
  dirtyStruct: boolean
  parent: XmlElement | null
}

export interface XmlText {
  kind: 'text'
  raw: string
  value: string
  dirty: boolean
  parent: XmlElement | null
}

export interface XmlRaw {
  kind: 'raw'
  raw: string
  parent: XmlElement | null
}

export type XmlNode = XmlElement | XmlText | XmlRaw

export interface XmlDocument {
  children: XmlNode[]
  source: string
}

export function getAttr(el: XmlElement, name: string): string | undefined {
  return el.attrs.find(a => a.name === name)?.value
}

export function setAttr(el: XmlElement, name: string, value: string): void {
  const a = el.attrs.find(x => x.name === name)
  if (a) {
    if (a.value !== value) {
      a.value = value
      a.dirty = true
    }
    return
  }
  el.attrs.push({ ws: ' ', name, eq: '=', quote: '"', rawValue: '', value, dirty: true, added: true })
}

export function removeAttr(el: XmlElement, name: string): boolean {
  const i = el.attrs.findIndex(a => a.name === name)
  if (i < 0) return false
  el.attrs.splice(i, 1)
  el.dirtyStruct = true
  return true
}

export function elements(parent: XmlElement | XmlDocument, tag?: string): XmlElement[] {
  const out: XmlElement[] = []
  for (const c of parent.children) {
    if (c.kind === 'element' && (tag === undefined || c.tag === tag)) out.push(c)
  }
  return out
}

export function firstElement(
  parent: XmlElement | XmlDocument,
  ...path: string[]
): XmlElement | undefined {
  let cur: XmlElement | XmlDocument = parent
  for (const tag of path) {
    const next: XmlElement | undefined = elements(cur, tag)[0]
    if (!next) return undefined
    cur = next
  }
  return cur as XmlElement
}

export function* walk(parent: XmlElement | XmlDocument): Generator<XmlElement> {
  for (const c of parent.children) {
    if (c.kind === 'element') {
      yield c
      yield* walk(c)
    }
  }
}
