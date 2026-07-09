import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  loadSave,
  packSave,
  streamCodec,
  parseXml,
  serializeDoc,
  compareDocs,
  validateChanges,
  type LoadedSave,
  type XmlDocument,
} from '@bse/core'
import { Inspector } from './components/Inspector.tsx'
import { SettingsPanel, DiffPanel, IssuesPanel } from './components/Panels.tsx'
import { EconomyPanel, CrewPanel, MapPanel } from './components/Domains.tsx'
const RawPanel = lazy(() => import('./components/RawPanel.tsx').then(m => ({ default: m.RawPanel })))
import { detectNative, type NativeBridge } from './native.ts'
import { applyTheme, loadThemePref, saveThemePref, type ThemePref } from './theme.ts'
import { I18nContext, loadLocale, makeI18n, saveLocale } from './i18n.tsx'
import type { Locale } from '@bse/core'

type Tab = 'settings' | 'economy' | 'crew' | 'map' | 'inspector' | 'raw' | 'diff' | 'issues'

type TabKey =
  | 'tabSettings'
  | 'tabEconomy'
  | 'tabCrew'
  | 'tabMap'
  | 'tabInspector'
  | 'tabDiff'
  | 'tabIssues'

const TABS: Array<[Tab, TabKey | null]> = [
  ['settings', 'tabSettings'],
  ['economy', 'tabEconomy'],
  ['crew', 'tabCrew'],
  ['map', 'tabMap'],
  ['inspector', 'tabInspector'],
  ['raw', null],
  ['diff', 'tabDiff'],
  ['issues', 'tabIssues'],
]

const THEME_IDS: Array<ThemePref> = ['auto', 'light', 'dark', 'latte', 'frappe', 'mocha']
const THEME_FIXED: Record<string, string> = { latte: 'Latte', frappe: 'Frappé', mocha: 'Mocha' }

export function App() {
  const [save, setSave] = useState<LoadedSave | null>(null)
  const [fileName, setFileName] = useState('')
  const [error, setError] = useState('')
  const [tab, setTab] = useState<Tab>('settings')
  const [version, setVersion] = useState(0)
  const [dragOver, setDragOver] = useState(false)
  const [native, setNative] = useState<NativeBridge | null>(null)
  const [filePath, setFilePath] = useState<string | null>(null)
  const [saveMsg, setSaveMsg] = useState('')
  const fileInput = useRef<HTMLInputElement>(null)

  const [themePref, setThemePref] = useState<ThemePref>(loadThemePref)
  const [isDark, setIsDark] = useState(true)
  const [locale, setLocale] = useState<Locale>(loadLocale)
  const i18n = useMemo(() => makeI18n(locale), [locale])
  const { t } = i18n

  useEffect(() => saveLocale(locale), [locale])

  useEffect(() => {
    void detectNative().then(setNative)
  }, [])

  useEffect(() => {
    setIsDark(applyTheme(themePref).dark)
    saveThemePref(themePref)
    if (themePref !== 'auto') return
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = () => setIsDark(applyTheme('auto').dark)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [themePref])

  const closeSave = useCallback(() => {
    if (!save) return
    const modified = serializeDoc(save.doc) !== save.gamesessionSource
    if (modified && !window.confirm(t('confirmClose'))) return
    setSave(null)
    setFileName('')
    setFilePath(null)
    setSaveMsg('')
    setError('')
    setVersion(0)
    if (fileInput.current) fileInput.current.value = ''
  }, [save, t])

  const onEdit = useCallback(() => setVersion(v => v + 1), [])

  const baselineDoc = useMemo(
    () => (save ? parseXml(save.gamesessionSource) : null),
    [save?.gamesessionSource],
  )

  const state = useMemo(() => {
    if (!save || !baselineDoc) return null
    const records = compareDocs(baselineDoc, save.doc)
    const issues = validateChanges(records, locale)
    const serialized = serializeDoc(save.doc)
    return {
      records,
      issues,
      modified: serialized !== save.gamesessionSource,
      chars: serialized.length,
    }
  }, [save, baselineDoc, version, locale])

  const openBytes = useCallback(async (bytes: Uint8Array, name: string, path: string | null) => {
    setError('')
    setSaveMsg('')
    try {
      const loaded = await loadSave(bytes, streamCodec)
      setSave(loaded)
      setFileName(name)
      setFilePath(path)
      setVersion(0)
      setTab('settings')
    } catch (e) {
      setSave(null)
      setError((e as Error).message)
    }
  }, [])

  const open = useCallback(
    async (f: File) => openBytes(new Uint8Array(await f.arrayBuffer()), f.name, null),
    [openBytes],
  )

  const openNative = useCallback(async () => {
    if (!native) return
    const res = await native.openSave()
    if (res) await openBytes(res.bytes, res.name, res.path)
  }, [native, openBytes])

  const applyRaw = useCallback(
    (doc: XmlDocument) => {
      setSave(s => (s ? { ...s, doc } : s))
      setVersion(v => v + 1)
      setTab('diff')
    },
    [],
  )

  const exportSave = useCallback(async () => {
    if (!save) return
    const packed = await packSave(save, streamCodec)
    const blob = new Blob([packed as BlobPart], { type: 'application/octet-stream' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = fileName || 'edited.save'
    a.click()
    URL.revokeObjectURL(url)
  }, [save, fileName])

  const saveOver = useCallback(async () => {
    if (!save || !native || !filePath) return
    try {
      const packed = await packSave(save, streamCodec)
      const bak = await native.saveOver(filePath, packed)
      setSaveMsg(bak ? t('savedBackup')(bak) : t('saved'))
    } catch (e) {
      setSaveMsg(t('errorPrefix') + (e as Error).message)
    }
  }, [save, native, filePath, t])

  const saveAs = useCallback(async () => {
    if (!save || !native) return
    try {
      const packed = await packSave(save, streamCodec)
      const path = await native.saveAs(fileName || 'edited.save', packed)
      if (path) {
        setFilePath(path)
        setFileName(path.split(/[\\/]/).pop() ?? fileName)
        setSaveMsg(t('savedTo')(path))
      }
    } catch (e) {
      setSaveMsg(t('errorPrefix') + (e as Error).message)
    }
  }, [save, native, fileName, t])

  return (
    <I18nContext.Provider value={i18n}>
    <div className="app">
      <div className="integrity">
        <span className="brand">bse</span>
        {save && state ? (
          <>
            <span className="seg ok">container byte-identical</span>
            <span className="seg ok">xml lossless</span>
            <span className="seg">
              <span className="num">{save.entries.length}</span> entries ·{' '}
              <span className="num">{state.chars.toLocaleString('ru')}</span> chars
            </span>
            <span className={`seg ${state.modified ? 'pend' : 'ok'}`}>
              {!state.modified
                ? t('noEdits')
                : state.records.length > 0
                  ? t('editsCount')(state.records.length)
                  : t('formattingChanged')}
            </span>
            <span className="spacer" />
            {saveMsg && <span className="seg">{saveMsg}</span>}
            <span className="seg">{fileName}</span>
            {native ? (
              <>
                <button
                  className="primary accent"
                  onClick={saveOver}
                  disabled={!state.modified || !filePath}
                  title={filePath ?? t('noPathHint')}
                >
                  {t('saveBak')}
                </button>
                <button className="primary" onClick={saveAs} disabled={!state.modified}>
                  {t('saveAs')}
                </button>
              </>
            ) : (
              <button className="primary accent" onClick={exportSave} disabled={!state.modified}>
                {t('exportSave')}
              </button>
            )}
            <button className="ghost" onClick={closeSave} title={t('closeTitle')}>
              {t('close')}
            </button>
          </>
        ) : (
          <>
            <span className="seg">{t('tagline')}</span>
            <span className="spacer" />
          </>
        )}
        <select
          className="theme"
          value={locale}
          onChange={e => setLocale(e.target.value as Locale)}
        >
          <option value="en">EN</option>
          <option value="ru">RU</option>
        </select>
        <select
          className="theme"
          value={themePref}
          onChange={e => setThemePref(e.target.value as ThemePref)}
        >
          {THEME_IDS.map(id => (
            <option key={id} value={id}>
              {THEME_FIXED[id] ??
                t(id === 'auto' ? 'themeAuto' : id === 'light' ? 'themeLight' : 'themeDark')}
            </option>
          ))}
        </select>
      </div>

      {save && state && baselineDoc ? (
        <>
          <div className="tabs">
            {TABS.map(([id, label]) => (
              <button
                key={id}
                className={`tab ${tab === id ? 'active' : ''}`}
                onClick={() => setTab(id)}
              >
                {label ? t(label) : 'XML'}
                {id === 'diff' && state.records.length > 0 && (
                  <span className="badge">{state.records.length}</span>
                )}
                {id === 'issues' && state.issues.length > 0 && (
                  <span className="badge">{state.issues.length}</span>
                )}
              </button>
            ))}
          </div>
          <div className="main">
            {tab === 'settings' && <SettingsPanel doc={save.doc} version={version} onEdit={onEdit} />}
            {tab === 'economy' && <EconomyPanel doc={save.doc} version={version} onEdit={onEdit} />}
            {tab === 'crew' && <CrewPanel doc={save.doc} version={version} onEdit={onEdit} />}
            {tab === 'map' && <MapPanel doc={save.doc} version={version} onEdit={onEdit} />}
            {tab === 'inspector' && <Inspector doc={save.doc} version={version} onEdit={onEdit} />}
            {tab === 'raw' && (
              <Suspense fallback={<div className="empty">{t('loadingEditor')}</div>}>
                <RawPanel doc={save.doc} dark={isDark} onApply={applyRaw} />
              </Suspense>
            )}
            {tab === 'diff' && <DiffPanel records={state.records} />}
            {tab === 'issues' && <IssuesPanel issues={state.issues} />}
          </div>
        </>
      ) : (
        <div className="main">
          <div
            className={`drop ${dragOver ? 'over' : ''}`}
            onDragOver={e => {
              e.preventDefault()
              setDragOver(true)
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={e => {
              e.preventDefault()
              setDragOver(false)
              const f = e.dataTransfer.files[0]
              if (f) void open(f)
            }}
          >
            <div>
              {t('dropHere')} <kbd>.save</kbd> {t('dropHereTail')}
            </div>
            <button
              className="primary"
              onClick={() => (native ? void openNative() : fileInput.current?.click())}
            >
              {t('openFile')}
            </button>
            <input
              ref={fileInput}
              type="file"
              accept=".save"
              hidden
              onChange={e => {
                const f = e.target.files?.[0]
                if (f) void open(f)
              }}
            />
            <div>{t('selfTestNote')}</div>
            {error && <div className="err">{error}</div>}
          </div>
        </div>
      )}
    </div>
    </I18nContext.Provider>
  )
}
