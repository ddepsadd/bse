export interface NativeOpenResult {
  path: string
  name: string
  bytes: Uint8Array
}

export interface NativeBridge {
  openSave(): Promise<NativeOpenResult | null>
  saveOver(path: string, bytes: Uint8Array): Promise<string>
  saveAs(defaultName: string, bytes: Uint8Array): Promise<string | null>
}

function b64encode(bytes: Uint8Array): string {
  let bin = ''
  const CHUNK = 0x8000
  for (let i = 0; i < bytes.length; i += CHUNK) {
    bin += String.fromCharCode(...bytes.subarray(i, i + CHUNK))
  }
  return btoa(bin)
}

function b64decode(s: string): Uint8Array {
  const bin = atob(s)
  const out = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
  return out
}

const FILTERS = [{ name: 'Barotrauma save', extensions: ['save'] }]

export async function detectNative(): Promise<NativeBridge | null> {
  if (typeof window === 'undefined' || !('__TAURI_INTERNALS__' in window)) return null
  const { invoke } = await import('@tauri-apps/api/core')
  const { open, save } = await import('@tauri-apps/plugin-dialog')
  return {
    async openSave() {
      const path = await open({ multiple: false, directory: false, filters: FILTERS })
      if (typeof path !== 'string') return null
      const b64 = await invoke<string>('read_save', { path })
      const name = path.split(/[\\/]/).pop() ?? 'save.save'
      return { path, name, bytes: b64decode(b64) }
    },
    async saveOver(path, bytes) {
      return invoke<string>('write_save_with_backup', { path, dataB64: b64encode(bytes) })
    },
    async saveAs(defaultName, bytes) {
      const path = await save({ defaultPath: defaultName, filters: FILTERS })
      if (!path) return null
      await invoke<string>('write_save_with_backup', { path, dataB64: b64encode(bytes) })
      return path
    },
  }
}
