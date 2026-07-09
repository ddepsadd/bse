export interface Codec {
  gzip(b: Uint8Array): Promise<Uint8Array>
  gunzip(b: Uint8Array): Promise<Uint8Array>
}

export const MAX_DECOMPRESSED_BYTES = 512 * 1024 * 1024

async function pump(
  stream: ReadableStream<Uint8Array>,
  limit: number,
): Promise<Uint8Array> {
  const reader = stream.getReader()
  const chunks: Uint8Array[] = []
  let total = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    total += value.byteLength
    if (total > limit) {
      await reader.cancel()
      throw new Error(
        `decompressed size exceeds ${limit} bytes — отказ (защита от gzip-бомбы)`,
      )
    }
    chunks.push(value)
  }
  const out = new Uint8Array(total)
  let p = 0
  for (const c of chunks) {
    out.set(c, p)
    p += c.byteLength
  }
  return out
}

export const streamCodec: Codec = {
  async gunzip(b) {
    const s = new Response(b as BufferSource & Uint8Array).body!.pipeThrough(
      new DecompressionStream('gzip'),
    )
    return pump(s, MAX_DECOMPRESSED_BYTES)
  },
  async gzip(b) {
    const s = new Response(b as BufferSource & Uint8Array).body!.pipeThrough(
      new CompressionStream('gzip'),
    )
    return pump(s, MAX_DECOMPRESSED_BYTES)
  },
}
