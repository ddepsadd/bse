import type { XmlDocument } from '../xml/node.ts'
import { walk } from '../xml/node.ts'
import { lookupSchema, type FieldSchema } from '../model/schema.ts'
import { parseBool, parseNumber } from '../model/valueFormat.ts'
import { VMSG, type Locale } from '../model/l10n.ts'

export type Severity = 'danger' | 'semantic'

export interface Issue {
  severity: Severity
  path: string
  attr: string
  value: string
  message: string
}

export function checkValue(schema: FieldSchema, value: string, loc: Locale = 'en'): string | undefined {
  const t = schema.type
  switch (t.kind) {
    case 'bool':
      return parseBool(value) === undefined ? VMSG.expectBool[loc] : undefined
    case 'enum':
      return t.values.includes(value) ? undefined : VMSG.expectEnum[loc] + t.values.join(', ')
    case 'int': {
      const n = parseNumber(value)
      if (n === undefined || !Number.isInteger(n)) return VMSG.expectInt[loc]
      if (t.min !== undefined && n < t.min) return VMSG.belowMin[loc] + t.min
      if (t.max !== undefined && n > t.max) return VMSG.aboveMax[loc] + t.max
      return undefined
    }
    case 'float': {
      const n = parseNumber(value)
      if (n === undefined) return VMSG.expectNum[loc]
      if (t.min !== undefined && n < t.min) return VMSG.belowMin[loc] + t.min
      if (t.max !== undefined && n > t.max) return VMSG.aboveMax[loc] + t.max
      return undefined
    }
    default:
      return undefined
  }
}

export function validateDoc(doc: XmlDocument, loc: Locale = 'en'): Issue[] {
  const out: Issue[] = []
  for (const el of walk(doc)) {
    for (const a of el.attrs) {
      if (!a.dirty) continue
      const schema = lookupSchema(el, a.name)
      if (!schema) continue
      const err = checkValue(schema, a.value, loc)
      if (err) {
        out.push({ severity: 'semantic', path: el.tag, attr: a.name, value: a.value, message: err })
      }
      if (schema.danger) {
        out.push({
          severity: 'danger',
          path: el.tag,
          attr: a.name,
          value: a.value,
          message: schema.label[loc] + VMSG.danger[loc],
        })
      }
    }
  }
  return out
}
