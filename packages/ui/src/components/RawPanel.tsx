import { useMemo, useState } from 'react'
import CodeMirror from '@uiw/react-codemirror'
import { xml } from '@codemirror/lang-xml'
import { tokyoNightStorm } from '@uiw/codemirror-theme-tokyo-night-storm'
import { parseXml, serializeDoc, type XmlDocument } from '@bse/core'
import { useI18n } from '../i18n.tsx'

export function RawPanel({
  doc,
  dark,
  onApply,
}: {
  doc: XmlDocument
  dark: boolean
  onApply: (doc: XmlDocument) => void
}) {
  const { t } = useI18n()
  const initial = useMemo(() => serializeDoc(doc), [doc])
  const [text, setText] = useState(initial)
  const [error, setError] = useState('')
  const dirty = text !== initial

  const apply = () => {
    try {
      const parsed = parseXml(text)
      if (serializeDoc(parsed) !== text) {
        setError(t('rawNotLossless'))
        return
      }
      setError('')
      onApply(parsed)
    } catch (e) {
      setError((e as Error).message)
    }
  }

  return (
    <div className="rawwrap">
      <div className="rawbar">
        <span className="path">
          gamesession.xml · {text.length.toLocaleString()} {t('rawChars')}
          {dirty ? ' · ' + t('rawUnsaved') : ''}
        </span>
        <span className="spacer" />
        {error && <span className="err">{error}</span>}
        <button className="primary" disabled={!dirty} onClick={() => { setText(initial); setError('') }}>
          {t('rawReset')}
        </button>
        <button className="primary accent" disabled={!dirty} onClick={apply}>
          {t('rawApply')}
        </button>
      </div>
      <CodeMirror
        value={text}
        height="calc(100vh - 170px)"
        theme={dark ? tokyoNightStorm : 'light'}
        extensions={[xml()]}
        onChange={setText}
        basicSetup={{ lineNumbers: true, foldGutter: true, highlightActiveLine: true }}
      />
    </div>
  )
}
