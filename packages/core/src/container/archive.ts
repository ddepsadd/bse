export interface Entry {
  name: string
  data: Uint8Array
}

export function readArchive(buf: Uint8Array): Entry[] {
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength)
  const dec = new TextDecoder('utf-16le')
  const out: Entry[] = []
  let p = 0
  while (p < buf.length) {
    if (p + 4 > buf.length) throw new Error(`archive: truncated nameLen at ${p}`)
    const nameLen = dv.getInt32(p, true)
    p += 4
    if (nameLen <= 0 || nameLen > 4096 || p + nameLen * 2 > buf.length) {
      throw new Error(`archive: implausible nameLen=${nameLen} at ${p - 4}`)
    }
    const name = dec.decode(buf.subarray(p, p + nameLen * 2))
    p += nameLen * 2
    if (p + 4 > buf.length) throw new Error(`archive: truncated dataLen for "${name}"`)
    const dataLen = dv.getInt32(p, true)
    p += 4
    if (dataLen < 0 || p + dataLen > buf.length) {
      throw new Error(`archive: implausible dataLen=${dataLen} for "${name}"`)
    }
    out.push({ name, data: buf.subarray(p, p + dataLen) })
    p += dataLen
  }
  return out
}

export function writeArchive(entries: Entry[]): Uint8Array {
  let size = 0
  for (const e of entries) size += 4 + e.name.length * 2 + 4 + e.data.length
  const out = new Uint8Array(size)
  const dv = new DataView(out.buffer)
  let p = 0
  for (const e of entries) {
    dv.setInt32(p, e.name.length, true)
    p += 4
    for (let i = 0; i < e.name.length; i++) {
      dv.setUint16(p, e.name.charCodeAt(i), true)
      p += 2
    }
    dv.setInt32(p, e.data.length, true)
    p += 4
    out.set(e.data, p)
    p += e.data.length
  }
  return out
}

export function bytesEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false
  return true
}
