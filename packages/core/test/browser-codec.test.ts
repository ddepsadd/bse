import { readFileSync } from 'node:fs'
import { streamCodec } from '../src/container/codec.ts'
import { loadSave, packSave } from '../src/save.ts'
import { firstElement, getAttr, setAttr } from '../src/xml/node.ts'
import { fixtureSavePath } from './fixture.ts'

const savePath = process.argv[2] ?? fixtureSavePath()
const bytes = new Uint8Array(readFileSync(savePath))

const loaded = await loadSave(bytes, streamCodec)
console.log('PASS  streamCodec: loadSave self-test passed (browser gzip path)')

const cs = firstElement(loaded.doc, 'Gamesession', 'MultiPlayerCampaign', 'campaignsettings')!
setAttr(cs, 'WorldHostility', 'Low')
const packed = await packSave(loaded, streamCodec)
const re = await loadSave(packed, streamCodec)
const cs2 = firstElement(re.doc, 'Gamesession', 'MultiPlayerCampaign', 'campaignsettings')!
if (getAttr(cs2, 'WorldHostility') !== 'Low') throw new Error('edit lost')
console.log(`PASS  streamCodec: edit → pack (${packed.length} bytes) → reload roundtrip`)
console.log('ALL PASS')
