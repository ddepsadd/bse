import { useState } from 'react'
import {
  lookupSchema,
  setAttr,
  parseBool,
  parseNumber,
  type XmlAttr,
  type XmlElement,
} from '@bse/core'
import { useI18n } from '../i18n.tsx'

export function AttrEditor({
  el,
  attr,
  onEdit,
}: {
  el: XmlElement
  attr: XmlAttr
  onEdit: () => void
}) {
  const { locale, t } = useI18n()
  const schema = lookupSchema(el, attr.name)
  const [invalid, setInvalid] = useState(false)

  const commit = (v: string) => {
    let bad = false
    if (schema) {
      const t = schema.type
      if (t.kind === 'bool') bad = parseBool(v) === undefined
      else if (t.kind === 'int') {
        const n = parseNumber(v)
        bad = n === undefined || !Number.isInteger(n)
      } else if (t.kind === 'float') bad = parseNumber(v) === undefined
      else if (t.kind === 'enum') bad = !t.values.includes(v)
    }
    setInvalid(bad)
    setAttr(el, attr.name, v)
    onEdit()
  }

  const cls = `${attr.dirty ? 'edited' : ''} ${invalid ? 'invalid' : ''}`
  const title = schema
    ? `${schema.label[locale]}${schema.warning ? '\n\n' + schema.warning[locale] : ''}${schema.danger ? '\n\n' + t('dangerHint') : ''}`
    : undefined

  let control
  if (schema?.type.kind === 'enum') {
    const values = schema.type.values
    control = (
      <select className={cls} value={attr.value} onChange={e => commit(e.target.value)}>
        {!values.includes(attr.value) && <option value={attr.value}>{attr.value}</option>}
        {values.map(v => (
          <option key={v} value={v}>
            {v}
          </option>
        ))}
      </select>
    )
  } else if (schema?.type.kind === 'bool') {
    control = (
      <select className={cls} value={attr.value} onChange={e => commit(e.target.value)}>
        {parseBool(attr.value) === undefined && <option value={attr.value}>{attr.value}</option>}
        <option value="True">True</option>
        <option value="False">False</option>
      </select>
    )
  } else {
    control = (
      <input
        className={cls}
        value={attr.value}
        size={Math.min(Math.max(attr.value.length, 3), 60)}
        onChange={e => commit(e.target.value)}
        spellCheck={false}
      />
    )
  }

  return (
    <span className="attr">
      <span
        className={`aname ${schema?.danger ? 'danger' : ''} ${schema ? 'known' : ''}`}
        title={title}
      >
        {attr.name}=
      </span>
      {control}
    </span>
  )
}
