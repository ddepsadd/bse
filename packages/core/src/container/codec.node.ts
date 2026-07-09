import { gzipSync, gunzipSync } from 'node:zlib'
import type { Codec } from './codec.ts'

export const nodeCodec: Codec = {
  async gzip(b) {
    return new Uint8Array(gzipSync(b))
  },
  async gunzip(b) {
    return new Uint8Array(gunzipSync(b))
  },
}
