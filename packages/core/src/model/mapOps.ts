import type { XmlDocument } from '../xml/node.ts'
import { walk, getAttr, setAttr } from '../xml/node.ts'
import { parseNumber } from './valueFormat.ts'

export interface RescaleResult {
  changed: number
  clampedLow: number
  clampedHigh: number
}

export function rescaleConnectionDifficulty(doc: XmlDocument, factor: number): RescaleResult {
  const res: RescaleResult = { changed: 0, clampedLow: 0, clampedHigh: 0 }
  if (!Number.isFinite(factor) || factor <= 0) return res
  for (const el of walk(doc)) {
    if (el.tag !== 'connection') continue
    const raw = getAttr(el, 'difficulty')
    if (raw === undefined) continue
    const n = parseNumber(raw)
    if (n === undefined) continue
    let v = Math.round(n * factor * 100) / 100
    if (v < 0) {
      v = 0
      res.clampedLow++
    }
    if (v > 100) {
      v = 100
      res.clampedHigh++
    }
    const s = String(v)
    if (s !== raw) {
      setAttr(el, 'difficulty', s)
      res.changed++
    }
  }
  return res
}
