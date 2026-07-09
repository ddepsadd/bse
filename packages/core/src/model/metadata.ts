import { firstElement, elements, getAttr, setAttr, type XmlDocument, type XmlElement } from '../xml/node.ts'
import { formatBool, formatFloat, parseBool, parseNumber } from './valueFormat.ts'

export type MetaType = 'System.Boolean' | 'System.Int32' | 'System.Single' | 'System.String'

export interface MetadataEntry {
  key: string
  type: MetaType
  raw: string
  value: boolean | number | string
  el: XmlElement
}

export function metadataElement(doc: XmlDocument): XmlElement | undefined {
  return firstElement(doc, 'Gamesession', 'MultiPlayerCampaign', 'Metadata')
    ?? firstElement(doc, 'Gamesession', 'SinglePlayerCampaign', 'Metadata')
}

export function readMetadata(doc: XmlDocument): MetadataEntry[] {
  const meta = metadataElement(doc)
  if (!meta) return []
  const out: MetadataEntry[] = []
  for (const d of elements(meta, 'Data')) {
    const key = getAttr(d, 'key') ?? ''
    const type = (getAttr(d, 'type') ?? 'System.String') as MetaType
    const raw = getAttr(d, 'value') ?? ''
    out.push({ key, type, raw, value: decodeMeta(raw, type), el: d })
  }
  return out
}

export function decodeMeta(raw: string, type: MetaType): boolean | number | string {
  switch (type) {
    case 'System.Boolean':
      return parseBool(raw) ?? false
    case 'System.Int32':
    case 'System.Single':
      return parseNumber(raw) ?? 0
    default:
      return raw
  }
}

export function encodeMeta(value: boolean | number | string, type: MetaType): string {
  switch (type) {
    case 'System.Boolean':
      return formatBool(Boolean(value))
    case 'System.Int32':
      return String(Math.trunc(Number(value)))
    case 'System.Single':
      return formatFloat(Number(value))
    default:
      return String(value)
  }
}

export function setMetadata(entry: MetadataEntry, value: boolean | number | string): void {
  setAttr(entry.el, 'value', encodeMeta(value, entry.type))
}
