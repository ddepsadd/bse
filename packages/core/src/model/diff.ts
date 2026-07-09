import type { XmlDocument, XmlElement, XmlNode } from '../xml/node.ts'
import { lookupSchema } from './schema.ts'
import { parseBool, parseNumber } from './valueFormat.ts'
import { VMSG, type Locale } from './l10n.ts'
import type { Issue } from '../validate/validate.ts'

export type ChangeKind = 'attr' | 'attr-added' | 'attr-removed' | 'element-added' | 'element-removed'

export interface ChangeRecord {
  kind: ChangeKind
  path: string
  attr: string
  oldValue: string | undefined
  newValue: string | undefined
  el?: XmlElement
}

function elKids(x: XmlDocument | XmlElement): XmlElement[] {
  return x.children.filter((c: XmlNode): c is XmlElement => c.kind === 'element')
}

function indexedName(el: XmlElement, siblings: XmlElement[]): string {
  const same = siblings.filter(c => c.tag === el.tag)
  if (same.length <= 1) return el.tag
  return `${el.tag}[${same.indexOf(el)}]`
}

export function compareDocs(baseline: XmlDocument, current: XmlDocument): ChangeRecord[] {
  const out: ChangeRecord[] = []

  const compareEl = (a: XmlElement, b: XmlElement, path: string) => {
    const aAttrs = new Map(a.attrs.map(x => [x.name, x]))
    const bAttrs = new Map(b.attrs.map(x => [x.name, x]))
    for (const [name, bAttr] of bAttrs) {
      const aAttr = aAttrs.get(name)
      if (!aAttr) {
        out.push({ kind: 'attr-added', path, attr: name, oldValue: undefined, newValue: bAttr.value, el: b })
      } else if (aAttr.value !== bAttr.value) {
        out.push({ kind: 'attr', path, attr: name, oldValue: aAttr.value, newValue: bAttr.value, el: b })
      }
    }
    for (const [name, aAttr] of aAttrs) {
      if (!bAttrs.has(name)) {
        out.push({ kind: 'attr-removed', path, attr: name, oldValue: aAttr.value, newValue: undefined, el: b })
      }
    }
    compareChildren(a, b, path)
  }

  const compareChildren = (a: XmlDocument | XmlElement, b: XmlDocument | XmlElement, path: string) => {
    const ak = elKids(a)
    const bk = elKids(b)
    const tags: string[] = []
    const seen = new Set<string>()
    for (const e of bk) if (!seen.has(e.tag)) { seen.add(e.tag); tags.push(e.tag) }
    for (const e of ak) if (!seen.has(e.tag)) { seen.add(e.tag); tags.push(e.tag) }
    for (const tag of tags) {
      const as = ak.filter(e => e.tag === tag)
      const bs = bk.filter(e => e.tag === tag)
      const n = Math.min(as.length, bs.length)
      for (let i = 0; i < n; i++) {
        const child = bs[i]!
        compareEl(as[i]!, child, path ? `${path}/${indexedName(child, bk)}` : indexedName(child, bk))
      }
      for (let i = n; i < bs.length; i++) {
        const child = bs[i]!
        out.push({
          kind: 'element-added',
          path: path ? `${path}/${indexedName(child, bk)}` : indexedName(child, bk),
          attr: '',
          oldValue: undefined,
          newValue: `<${child.tag}> (${child.attrs.length} attrs, ${elKids(child).length} children)`,
          el: child,
        })
      }
      for (let i = n; i < as.length; i++) {
        const child = as[i]!
        out.push({
          kind: 'element-removed',
          path: path ? `${path}/${indexedName(child, ak)}` : indexedName(child, ak),
          attr: '',
          oldValue: `<${child.tag}> (${child.attrs.length} attrs, ${elKids(child).length} children)`,
          newValue: undefined,
        })
      }
    }
  }

  compareChildren(baseline, current, '')
  return out
}

export function validateChanges(records: ChangeRecord[], loc: Locale = 'en'): Issue[] {
  const out: Issue[] = []
  for (const r of records) {
    if (!r.el || r.newValue === undefined || r.kind === 'element-added') continue
    const schema = lookupSchema(r.el, r.attr)
    if (!schema) continue
    const t = schema.type
    let err: string | undefined
    if (t.kind === 'bool' && parseBool(r.newValue) === undefined) err = VMSG.expectBool[loc]
    else if (t.kind === 'enum' && !t.values.includes(r.newValue))
      err = VMSG.expectEnum[loc] + t.values.join(', ')
    else if (t.kind === 'int' || t.kind === 'float') {
      const n = parseNumber(r.newValue)
      if (n === undefined || (t.kind === 'int' && !Number.isInteger(n))) {
        err = t.kind === 'int' ? VMSG.expectInt[loc] : VMSG.expectNum[loc]
      } else if (t.min !== undefined && n < t.min) err = VMSG.belowMin[loc] + t.min
      else if (t.max !== undefined && n > t.max) err = VMSG.aboveMax[loc] + t.max
    }
    if (err) {
      out.push({ severity: 'semantic', path: r.path, attr: r.attr, value: r.newValue, message: err })
    }
    if (schema.danger) {
      out.push({
        severity: 'danger',
        path: r.path,
        attr: r.attr,
        value: r.newValue,
        message: schema.label[loc] + VMSG.danger[loc],
      })
    }
  }
  return out
}
