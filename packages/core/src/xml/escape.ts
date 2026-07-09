const NAMED: Record<string, string> = Object.assign(Object.create(null), {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
})

function isValidCodePoint(c: number): boolean {
  if (!Number.isInteger(c) || c <= 0 || c > 0x10ffff) return false
  if (c >= 0xd800 && c <= 0xdfff) return false
  return true
}

export function decodeEntities(s: string): string {
  if (s.indexOf('&') < 0) return s
  return s.replace(/&(#[xX]?[0-9a-fA-F]+|[a-zA-Z]+);/g, (m, body: string) => {
    if (body.startsWith('#')) {
      const hex = body[1] === 'x' || body[1] === 'X'
      const code = parseInt(body.slice(hex ? 2 : 1), hex ? 16 : 10)
      return isValidCodePoint(code) ? String.fromCodePoint(code) : m
    }
    return Object.hasOwn(NAMED, body) ? NAMED[body]! : m
  })
}

function encodeControls(s: string): string {
  return s.replace(/[\n\r\t]/g, c => `&#${c.charCodeAt(0)};`)
}

export function encodeAttrValue(s: string, quote: '"' | "'"): string {
  let out = s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  out = quote === '"' ? out.replace(/"/g, '&quot;') : out.replace(/'/g, '&apos;')
  return encodeControls(out)
}

export function encodeText(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}
