import { useMemo, useState } from 'react'
import type { XmlDocument, XmlElement, XmlNode } from '@bse/core'
import { AttrEditor } from './AttrEditor.tsx'
import { useI18n } from '../i18n.tsx'

const MATCH_CAP = 400

interface SearchIndex {
  visible: Set<XmlElement>
  hits: Set<XmlElement>
  total: number
}

function buildSearch(doc: XmlDocument, q: string): SearchIndex | null {
  const query = q.trim().toLowerCase()
  if (!query) return null
  const visible = new Set<XmlElement>()
  const hits = new Set<XmlElement>()
  let total = 0

  const matches = (el: XmlElement) => {
    if (el.tag.toLowerCase().includes(query)) return true
    for (const a of el.attrs) {
      if (a.name.toLowerCase().includes(query) || a.value.toLowerCase().includes(query)) return true
    }
    return false
  }

  const visit = (el: XmlElement): boolean => {
    let any = false
    if (matches(el)) {
      total++
      if (hits.size < MATCH_CAP) hits.add(el)
      any = true
    }
    for (const c of el.children) {
      if (c.kind === 'element' && visit(c)) any = true
    }
    if (any) visible.add(el)
    return any
  }
  for (const c of doc.children) if (c.kind === 'element') visit(c)
  return { visible, hits, total }
}

function ElementNode({
  el,
  depth,
  search,
  version,
  onEdit,
}: {
  el: XmlElement
  depth: number
  search: SearchIndex | null
  version: number
  onEdit: () => void
}) {
  const { t } = useI18n()
  const [openState, setOpen] = useState<boolean | null>(null)
  const kids = el.children.filter((c): c is XmlElement => c.kind === 'element')

  if (search && !search.visible.has(el)) return null

  const open = search ? true : (openState ?? depth < 2)
  const isHit = search?.hits.has(el) ?? false

  return (
    <div className="node">
      <div className="row">
        <button
          className="toggle"
          onClick={() => setOpen(!open)}
          aria-label={open ? t('collapse') : t('expand')}
        >
          {kids.length > 0 ? (open ? '▾' : '▸') : '·'}
        </button>
        <span className={`tag ${isHit ? 'hit' : ''}`}>&lt;{el.tag}&gt;</span>
        {kids.length > 0 && <span className="count">{kids.length}</span>}
        {el.attrs.map((a, i) => (
          <AttrEditor key={`${a.name}:${i}`} el={el} attr={a} onEdit={onEdit} />
        ))}
      </div>
      {open && kids.length > 0 && (
        <div className="kids">
          {kids.map((c, i) => (
            <ElementNode
              key={i}
              el={c}
              depth={depth + 1}
              search={search}
              version={version}
              onEdit={onEdit}
            />
          ))}
        </div>
      )}
    </div>
  )
}

export function Inspector({
  doc,
  version,
  onEdit,
}: {
  doc: XmlDocument
  version: number
  onEdit: () => void
}) {
  const { t } = useI18n()
  const [query, setQuery] = useState('')
  const search = useMemo(() => buildSearch(doc, query), [doc, query, version])
  const roots = doc.children.filter((c): c is XmlElement => c.kind === 'element')

  return (
    <div>
      <input
        className="search"
        placeholder={t('searchPlaceholder')}
        value={query}
        onChange={e => setQuery(e.target.value)}
        spellCheck={false}
      />
      {search && (
        <div className="more">
          {t('matches')(search.total)}
          {search.total > MATCH_CAP ? t('matchesCapped')(MATCH_CAP) : ''}
        </div>
      )}
      <div className="tree">
        {roots.map((r, i) => (
          <ElementNode
            key={i}
            el={r}
            depth={0}
            search={search}
            version={version}
            onEdit={onEdit}
          />
        ))}
      </div>
    </div>
  )
}
