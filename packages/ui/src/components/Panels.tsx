import {
  SCHEMA,
  HOSTILITY_TABLE,
  HOSTILITY_WARNING,
  firstElement,
  getAttr,
  setAttr,
  type ChangeRecord,
  type Issue,
  type XmlDocument,
  type XmlElement,
} from '@bse/core'
import { useI18n } from '../i18n.tsx'

function SettingsField({
  el,
  attrName,
  onEdit,
}: {
  el: XmlElement
  attrName: string
  onEdit: () => void
}) {
  const { locale, t } = useI18n()
  const key = `campaignsettings/@${attrName}`
  const schema = SCHEMA[key]
  if (!schema) return null
  const attr = el.attrs.find(a => a.name === attrName)
  if (!attr) return null
  const t2 = schema.type

  let control
  if (t2.kind === 'enum') {
    control = (
      <select
        value={attr.value}
        onChange={e => {
          setAttr(el, attrName, e.target.value)
          onEdit()
        }}
      >
        {t2.values.map(v => (
          <option key={v} value={v}>
            {v}
          </option>
        ))}
      </select>
    )
  } else if (t2.kind === 'bool') {
    control = (
      <select
        value={attr.value}
        onChange={e => {
          setAttr(el, attrName, e.target.value)
          onEdit()
        }}
      >
        <option value="True">True</option>
        <option value="False">False</option>
      </select>
    )
  } else {
    control = (
      <input
        value={attr.value}
        onChange={e => {
          setAttr(el, attrName, e.target.value)
          onEdit()
        }}
        spellCheck={false}
      />
    )
  }

  const range =
    (t2.kind === 'int' || t2.kind === 'float') && (t2.min !== undefined || t2.max !== undefined)
      ? `${t2.min ?? '−∞'} … ${t2.max ?? '∞'}${t2.kind === 'float' && t2.step ? ` / ${t('step')} ${t2.step}` : ''}`
      : null

  return (
    <div className={`field ${attr.dirty ? 'edited' : ''}`}>
      <label>{schema.label[locale]}</label>
      {control}
      <span className="id">
        {attrName}
        {range ? <span className="range">  {range}</span> : null}
      </span>
    </div>
  )
}

export function SettingsPanel({
  doc,
  onEdit,
}: {
  doc: XmlDocument
  version: number
  onEdit: () => void
}) {
  const { locale, t } = useI18n()
  const cs =
    firstElement(doc, 'Gamesession', 'MultiPlayerCampaign', 'campaignsettings') ??
    firstElement(doc, 'Gamesession', 'SinglePlayerCampaign', 'campaignsettings')
  if (!cs) return <div className="empty">{t('csMissing')}</div>

  const hostility = getAttr(cs, 'WorldHostility') ?? ''
  const eff = HOSTILITY_TABLE[hostility]

  const group = (names: string[]) =>
    names.map(n => <SettingsField key={n} el={cs} attrName={n} onEdit={onEdit} />)

  return (
    <div className="panel">
      <h2>{t('secDifficulty')}</h2>
      <div className="grid">
        {group(['WorldHostility', 'MaxMissionCount', 'PatdownProbability', 'RadiationEnabled'])}
      </div>
      {eff && (
        <div className="warnbox">
          {hostility}: ExtraEventManagerDifficulty {eff.extraEventManagerDifficulty >= 0 ? '+' : ''}
          {eff.extraEventManagerDifficulty}, LevelDifficultyMultiplier ×
          {eff.levelDifficultyMultiplier}. {HOSTILITY_WARNING[locale]}
        </div>
      )}

      <h2>{t('secMultipliers')}</h2>
      <div className="grid">
        {group([
          'CrewVitalityMultiplier',
          'NonCrewVitalityMultiplier',
          'OxygenMultiplier',
          'FuelMultiplier',
          'MissionRewardMultiplier',
          'ExperienceRewardMultiplier',
          'ShopPriceMultiplier',
          'ShipyardPriceMultiplier',
          'RepairFailMultiplier',
        ])}
      </div>

      <h2>{t('secStart')}</h2>
      <div className="grid">{group(['StartingBalanceAmount', 'StartItemSet', 'ShowHuskWarning'])}</div>
    </div>
  )
}

export function DiffPanel({ records }: { records: ChangeRecord[] }) {
  const { t } = useI18n()
  if (records.length === 0) return <div className="empty">{t('diffEmpty')}</div>
  return (
    <table className="table">
      <thead>
        <tr>
          <th>{t('colType')}</th>
          <th>{t('colPath')}</th>
          <th>{t('colAttr')}</th>
          <th>{t('colBefore')}</th>
          <th>{t('colAfter')}</th>
        </tr>
      </thead>
      <tbody>
        {records.map((d, i) => (
          <tr key={i}>
            <td className="path">{d.kind}</td>
            <td className="path">{d.path}</td>
            <td className="attr-n">{d.attr}</td>
            <td className="old">{d.oldValue ?? ''}</td>
            <td className="new">{d.newValue ?? ''}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

export function IssuesPanel({ issues }: { issues: Issue[] }) {
  const { t } = useI18n()
  if (issues.length === 0) return <div className="empty">{t('issuesEmpty')}</div>
  return (
    <table className="table">
      <thead>
        <tr>
          <th>{t('colLevel')}</th>
          <th>{t('colPath')}</th>
          <th>{t('colAttr')}</th>
          <th>{t('colValue')}</th>
          <th>{t('colMessage')}</th>
        </tr>
      </thead>
      <tbody>
        {issues.map((it, i) => (
          <tr key={i}>
            <td className={`sev-${it.severity}`}>{it.severity}</td>
            <td className="path">{it.path}</td>
            <td className="attr-n">{it.attr}</td>
            <td>{it.value}</td>
            <td>{it.message}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
