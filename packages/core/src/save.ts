import { readArchive, writeArchive, bytesEqual, type Entry } from './container/archive.ts'
import type { Codec } from './container/codec.ts'
import { parseXml } from './xml/parse.ts'
import { serializeDoc } from './xml/serialize.ts'
import type { XmlDocument } from './xml/node.ts'

export const GAMESESSION = 'gamesession.xml'

export interface LoadedSave {
  entries: Entry[]
  gamesessionIndex: number
  gamesessionSource: string
  doc: XmlDocument
}

export interface SelfTestReport {
  archiveLossless: boolean
  xmlLossless: boolean
  entryNames: string[]
}

export async function loadSave(saveBytes: Uint8Array, codec: Codec): Promise<LoadedSave> {
  const container = await codec.gunzip(saveBytes)
  const entries = readArchive(container)

  if (!bytesEqual(writeArchive(entries), container)) {
    throw new Error('self-test failed: container round-trip is not byte-identical, refusing to edit')
  }

  const gi = entries.findIndex(e => e.name === GAMESESSION)
  if (gi < 0) throw new Error(`save has no ${GAMESESSION} (entries: ${entries.map(e => e.name).join(', ')})`)

  const src = new TextDecoder('utf-8', { ignoreBOM: true }).decode(entries[gi]!.data)
  if (!bytesEqual(new TextEncoder().encode(src), entries[gi]!.data)) {
    throw new Error('self-test failed: gamesession.xml is not valid UTF-8 (lossy decode), refusing to edit')
  }
  const doc = parseXml(src)

  if (serializeDoc(doc) !== src) {
    throw new Error('self-test failed: XML round-trip is not identical, refusing to edit')
  }

  return { entries, gamesessionIndex: gi, gamesessionSource: src, doc }
}

export async function packSave(loaded: LoadedSave, codec: Codec): Promise<Uint8Array> {
  const xml = serializeDoc(loaded.doc)
  const entries = loaded.entries.map((e, i) =>
    i === loaded.gamesessionIndex ? { name: e.name, data: new TextEncoder().encode(xml) } : e,
  )
  return codec.gzip(writeArchive(entries))
}

export function selfTest(loaded: LoadedSave): SelfTestReport {
  return {
    archiveLossless: true,
    xmlLossless: serializeDoc(loaded.doc) === loaded.gamesessionSource,
    entryNames: loaded.entries.map(e => e.name),
  }
}
