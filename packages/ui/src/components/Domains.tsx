import { Fragment, useMemo, useState } from 'react'
import {
  firstElement,
  elements,
  getAttr,
  setAttr,
  walk,
  rescaleConnectionDifficulty,
  type XmlDocument,
  type XmlElement,
} from '@bse/core'
import { useI18n } from '../i18n.tsx'

function Cell({
  el,
  name,
  onEdit,
  width = 90,
}: {
  el: XmlElement
  name: string
  onEdit: () => void
  width?: number
}) {
  const attr = el.attrs.find(a => a.name === name)
  if (!attr) return <span className="more">—</span>
  return (
    <input
      className={`cell ${attr.dirty ? 'edited' : ''}`}
      style={{ width }}
      value={attr.value}
      spellCheck={false}
      onChange={e => {
        setAttr(el, name, e.target.value)
        onEdit()
      }}
    />
  )
}

function locationOf(el: XmlElement): XmlElement | null {
  let cur = el.parent
  while (cur && cur.tag !== 'location') cur = cur.parent
  return cur
}

export function EconomyPanel({
  doc,
  onEdit,
}: {
  doc: XmlDocument
  version: number
  onEdit: () => void
}) {
  const { t } = useI18n()
  const [expanded, setExpanded] = useState<XmlElement | null>(null)
  const campaign =
    firstElement(doc, 'Gamesession', 'MultiPlayerCampaign') ??
    firstElement(doc, 'Gamesession', 'SinglePlayerCampaign')
  const wallet = campaign ? firstElement(campaign, 'Wallet') : undefined
  const stores = useMemo(() => [...walk(doc)].filter(e => e.tag === 'store'), [doc])

  return (
    <div className="panel wide">
      <h2>{t('wallet')}</h2>
      <div className="grid">
        {wallet && (
          <>
            <div className={`field ${wallet.attrs.find(a => a.name === 'balance')?.dirty ? 'edited' : ''}`}>
              <label>{t('crewBank')}</label>
              <Cell el={wallet} name="balance" onEdit={onEdit} width={140} />
            </div>
            <div className="field">
              <label>{t('rewardDist')}</label>
              <Cell el={wallet} name="rewarddistribution" onEdit={onEdit} width={140} />
            </div>
          </>
        )}
      </div>

      <h2>{t('stores')(stores.length)}</h2>
      <table className="table">
        <thead>
          <tr>
            <th>{t('colLocation')}</th>
            <th>identifier</th>
            <th>{t('colBalance')}</th>
            <th>{t('colPriceMod')}</th>
            <th>{t('colStock')}</th>
          </tr>
        </thead>
        <tbody>
          {stores.map((st, i) => {
            const loc = locationOf(st)
            const stock = elements(st, 'stock')
            const open = expanded === st
            return (
              <Fragment key={i}>
                <tr>
                  <td>{loc ? getAttr(loc, 'name') ?? '?' : '?'}</td>
                  <td className="path">{getAttr(st, 'identifier') ?? ''}</td>
                  <td><Cell el={st} name="balance" onEdit={onEdit} /></td>
                  <td><Cell el={st} name="pricemodifier" onEdit={onEdit} width={60} /></td>
                  <td>
                    <button className="linkish" onClick={() => setExpanded(open ? null : st)}>
                      {t('stockItems')(stock.length)} {open ? '▾' : '▸'}
                    </button>
                  </td>
                </tr>
                {open && (
                  <tr>
                    <td colSpan={5}>
                      <div className="stockgrid">
                        {stock.map((s, j) => (
                          <span key={j} className="stockitem">
                            <span className="path">{getAttr(s, 'id')}</span>
                            <Cell el={s} name="qty" onEdit={onEdit} width={46} />
                          </span>
                        ))}
                      </div>
                    </td>
                  </tr>
                )}
              </Fragment>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

export function CrewPanel({
  doc,
  onEdit,
}: {
  doc: XmlDocument
  version: number
  onEdit: () => void
}) {
  const { t } = useI18n()
  const chars = useMemo(
    () => [...walk(doc)].filter(e => e.tag === 'Character' && firstElement(e, 'job')),
    [doc],
  )
  if (chars.length === 0) return <div className="empty">{t('crewEmpty')}</div>
  return (
    <div className="panel wide">
      {chars.map((c, i) => {
        const job = firstElement(c, 'job')!
        const skills = elements(job, 'skill')
        const talents = elements(firstElement(c, 'Talents') ?? { children: [] } as never, 'Talent')
        const health = firstElement(c, 'health')
        const afflictions = health ? elements(health, 'Affliction') : []
        return (
          <div className="card" key={i}>
            <div className="cardhead">
              <span className="tag">{getAttr(c, 'name')}</span>
              <span className="path">{getAttr(job, 'identifier')}</span>
              {getAttr(c, 'IsOnReserveBench') === 'True' && <span className="chip">{t('reserve')}</span>}
            </div>
            <div className="grid">
              <div className="field">
                <label>{t('xp')}</label>
                <Cell el={c} name="experiencepoints" onEdit={onEdit} width={120} />
              </div>
              <div className="field">
                <label>{t('salary')}</label>
                <Cell el={c} name="salary" onEdit={onEdit} width={120} />
              </div>
              <div className="field">
                <label>{t('talentPoints')}</label>
                <Cell el={c} name="additionaltalentpoints" onEdit={onEdit} width={120} />
              </div>
            </div>
            <h2>{t('skills')}</h2>
            <div className="grid">
              {skills.map((s, j) => (
                <div className="field" key={j}>
                  <label>{getAttr(s, 'identifier')}</label>
                  <Cell el={s} name="level" onEdit={onEdit} width={120} />
                </div>
              ))}
            </div>
            {talents.length > 0 && (
              <>
                <h2>{t('talents')}</h2>
                <div className="chips">
                  {talents.map((t, j) => (
                    <span className="chip" key={j}>
                      {getAttr(t, 'identifier')}
                    </span>
                  ))}
                </div>
              </>
            )}
            {afflictions.length > 0 && (
              <>
                <h2>{t('afflictions')}</h2>
                <div className="grid">
                  {afflictions.map((a, j) => (
                    <div className="field" key={j}>
                      <label>{getAttr(a, 'identifier') ?? getAttr(a, 'name') ?? 'affliction'}</label>
                      <Cell el={a} name="strength" onEdit={onEdit} width={120} />
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        )
      })}
    </div>
  )
}

export function MapPanel({
  doc,
  version,
  onEdit,
}: {
  doc: XmlDocument
  version: number
  onEdit: () => void
}) {
  const { t } = useI18n()
  const [factor, setFactor] = useState('1.6')
  const [rescaleMsg, setRescaleMsg] = useState('')
  const [showConnections, setShowConnections] = useState(false)

  const map = useMemo(() => {
    for (const el of walk(doc)) if (el.tag === 'map') return el
    return undefined
  }, [doc])
  const radiation = map ? firstElement(map, 'Radiation') : undefined
  const locations = map ? elements(map, 'location') : []
  const connections = map ? elements(map, 'connection') : []

  const diffStats = useMemo(() => {
    const vals = connections
      .map(c => Number(getAttr(c, 'difficulty')))
      .filter(n => Number.isFinite(n))
    if (vals.length === 0) return null
    return {
      n: vals.length,
      min: Math.min(...vals),
      max: Math.max(...vals),
      avg: vals.reduce((a, b) => a + b, 0) / vals.length,
    }
  }, [connections, version])

  if (!map) return <div className="empty">{t('mapMissing')}</div>

  return (
    <div className="panel wide">
      <h2>{t('radiation')}</h2>
      <div className="grid">
        {radiation && (
          <>
            <div className="field">
              <label>{t('radEnabled')}</label>
              <Cell el={radiation} name="Enabled" onEdit={onEdit} width={90} />
            </div>
            <div className="field">
              <label>{t('radAmount')}</label>
              <Cell el={radiation} name="Amount" onEdit={onEdit} width={90} />
            </div>
          </>
        )}
      </div>

      <h2>{t('bakedDifficulty')}</h2>
      {diffStats && (
        <div className="warnbox">
          {t('bakedHint')(
            diffStats.n,
            diffStats.min.toFixed(1),
            diffStats.max.toFixed(1),
            diffStats.avg.toFixed(1),
          )}
        </div>
      )}
      <div className="rescale">
        <span>{t('rescaleLabel')}</span>
        <input
          value={factor}
          onChange={e => setFactor(e.target.value)}
          style={{ width: 70 }}
          className="cell"
          spellCheck={false}
        />
        <button
          className="primary"
          onClick={() => {
            const f = Number(factor)
            if (!Number.isFinite(f) || f <= 0) {
              setRescaleMsg(t('rescaleBadFactor'))
              return
            }
            const res = rescaleConnectionDifficulty(doc, f)
            setRescaleMsg(t('rescaleResult')(res.changed, res.clampedHigh, res.clampedLow))
            onEdit()
          }}
        >
          {t('rescaleBtn')}
        </button>
        {rescaleMsg && <span className="path">{rescaleMsg}</span>}
      </div>
      <div>
        <button className="linkish" onClick={() => setShowConnections(!showConnections)}>
          {showConnections ? t('hideConnections') : t('showConnections')(connections.length)}
        </button>
        {showConnections && (
          <div className="stockgrid">
            {connections.map((c, i) => (
              <span key={i} className="stockitem">
                <span className="path">#{i}</span>
                <Cell el={c} name="difficulty" onEdit={onEdit} width={64} />
              </span>
            ))}
          </div>
        )}
      </div>

      <h2>{t('locations')(locations.length)}</h2>
      <table className="table">
        <thead>
          <tr>
            <th>{t('colName')}</th>
            <th>{t('colLocType')}</th>
            <th>{t('colDiscovered')}</th>
            <th>{t('colReputation')}</th>
            <th>{t('colFaction')}</th>
          </tr>
        </thead>
        <tbody>
          {locations.map((l, i) => (
            <tr key={i}>
              <td>{getAttr(l, 'name')}</td>
              <td className="path">{getAttr(l, 'type')}</td>
              <td><Cell el={l} name="discovered" onEdit={onEdit} width={70} /></td>
              <td><Cell el={l} name="reputation" onEdit={onEdit} width={80} /></td>
              <td className="path">{getAttr(l, 'factionidentifier') ?? ''}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
