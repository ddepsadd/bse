export function formatBool(v: boolean): string {
  return v ? 'True' : 'False'
}

export function parseBool(s: string): boolean | undefined {
  const t = s.trim().toLowerCase()
  if (t === 'true') return true
  if (t === 'false') return false
  return undefined
}

export function formatFloat(n: number): string {
  if (!Number.isFinite(n)) return '0'
  return String(n)
}

export function parseNumber(s: string): number | undefined {
  const t = s.trim()
  if (t === '') return undefined
  const n = Number(t)
  return Number.isFinite(n) ? n : undefined
}
