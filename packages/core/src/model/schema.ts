import type { XmlElement } from '../xml/node.ts'
import type { LText } from './l10n.ts'
import {
  WORLD_HOSTILITY,
  STARTING_BALANCE,
  PATDOWN_PROBABILITY,
  START_ITEM_SET,
  HOSTILITY_WARNING,
} from './campaignSettings.ts'

export type FieldType =
  | { kind: 'int'; min?: number; max?: number }
  | { kind: 'float'; min?: number; max?: number; step?: number }
  | { kind: 'bool' }
  | { kind: 'enum'; values: readonly string[] }
  | { kind: 'string' }

export interface FieldSchema {
  label: LText
  type: FieldType
  danger?: boolean
  warning?: LText
}

const mult = (min: number, max: number, step = 0.1): FieldType => ({
  kind: 'float',
  min,
  max,
  step,
})

const L = (en: string, ru: string): LText => ({ en, ru })

export const SCHEMA: Record<string, FieldSchema> = {
  'campaignsettings/@WorldHostility': {
    label: L('World hostility', 'Враждебность мира'),
    type: { kind: 'enum', values: WORLD_HOSTILITY },
    warning: HOSTILITY_WARNING,
  },
  'campaignsettings/@StartingBalanceAmount': {
    label: L('Starting balance', 'Стартовый баланс'),
    type: { kind: 'enum', values: STARTING_BALANCE },
  },
  'campaignsettings/@PatdownProbability': {
    label: L('Patdown chance', 'Шанс обыска'),
    type: { kind: 'enum', values: PATDOWN_PROBABILITY },
  },
  'campaignsettings/@StartItemSet': {
    label: L('Starting item set', 'Стартовый набор'),
    type: { kind: 'enum', values: START_ITEM_SET },
  },
  'campaignsettings/@MaxMissionCount': {
    label: L('Max missions', 'Макс. миссий'),
    type: { kind: 'int', min: 1, max: 10 },
  },
  'campaignsettings/@RadiationEnabled': { label: L('Radiation', 'Радиация'), type: { kind: 'bool' } },
  'campaignsettings/@ShowHuskWarning': {
    label: L('Husk warning', 'Предупреждение о хаске'),
    type: { kind: 'bool' },
  },
  'campaignsettings/@CrewVitalityMultiplier': { label: L('Crew HP', 'HP экипажа'), type: mult(0.5, 2) },
  'campaignsettings/@NonCrewVitalityMultiplier': {
    label: L('Mob/NPC HP', 'HP мобов/NPC'),
    type: mult(0.5, 3),
  },
  'campaignsettings/@OxygenMultiplier': {
    label: L('Oxygen consumption', 'Расход кислорода'),
    type: mult(0.2, 2),
  },
  'campaignsettings/@FuelMultiplier': {
    label: L('Fuel consumption', 'Расход топлива'),
    type: mult(0.2, 2),
  },
  'campaignsettings/@MissionRewardMultiplier': {
    label: L('Mission reward', 'Награда за миссии'),
    type: mult(0.5, 2),
  },
  'campaignsettings/@ExperienceRewardMultiplier': {
    label: L('Experience', 'Опыт'),
    type: mult(0.5, 2),
  },
  'campaignsettings/@ShopPriceMultiplier': {
    label: L('Shop prices', 'Цены магазинов'),
    type: mult(0.1, 3),
  },
  'campaignsettings/@ShipyardPriceMultiplier': {
    label: L('Shipyard prices', 'Цены верфи'),
    type: mult(0.1, 3),
  },
  'campaignsettings/@RepairFailMultiplier': {
    label: L('Repair failure', 'Провал ремонта'),
    type: mult(0.5, 5, 0.5),
  },

  'Wallet/@balance': { label: L('Crew bank', 'Банк экипажа'), type: { kind: 'int', min: 0 } },
  'Wallet/@rewarddistribution': {
    label: L('Reward distribution, %', 'Распределение наград, %'),
    type: { kind: 'int', min: 0, max: 100 },
  },

  'Character/@salary': { label: L('Salary', 'Зарплата'), type: { kind: 'int', min: 0 } },
  'Character/@experiencepoints': { label: L('Experience', 'Опыт'), type: { kind: 'int', min: 0 } },
  'Character/@additionaltalentpoints': {
    label: L('Extra talent points', 'Доп. очки талантов'),
    type: { kind: 'int', min: 0 },
  },
  'Character/@permanentlydead': { label: L('Permanently dead', 'Пермасмерть'), type: { kind: 'bool' } },
  'Character/@IsOnReserveBench': {
    label: L('Reserve bench', 'Резервная скамья'),
    type: { kind: 'bool' },
  },
  'skill/@level': { label: L('Skill level', 'Уровень скилла'), type: { kind: 'float', min: 0, max: 100 } },
  'Affliction/@strength': { label: L('Affliction strength', 'Сила афликции'), type: { kind: 'float', min: 0 } },

  'store/@balance': { label: L('Store balance', 'Баланс магазина'), type: { kind: 'int', min: 0 } },
  'store/@pricemodifier': { label: L('Price modifier', 'Модификатор цен'), type: { kind: 'int' } },
  'stock/@qty': { label: L('Quantity', 'Количество'), type: { kind: 'int', min: 0 } },

  'location/@discovered': { label: L('Discovered', 'Открыта'), type: { kind: 'bool' } },
  'location/@reputation': { label: L('Location reputation', 'Репутация локации'), type: { kind: 'float' } },
  'connection/@difficulty': {
    label: L('Difficulty (baked)', 'Сложность (запечённая)'),
    type: { kind: 'float', min: 0, max: 100 },
    warning: L(
      'Baked at map generation; the game reads this value as is.',
      'Запечено при генерации карты; игра читает это значение как есть.',
    ),
  },
  'Radiation/@Enabled': { label: L('Radiation enabled', 'Радиация включена'), type: { kind: 'bool' } },
  'Radiation/@Amount': { label: L('Radiation amount', 'Уровень радиации'), type: { kind: 'float' } },
  'mission/@TimesAttempted': { label: L('Attempts', 'Попыток'), type: { kind: 'int', min: 0 } },
  'mission/@selected': { label: L('Selected', 'Выбрана'), type: { kind: 'bool' } },

  'Gamesession/@version': { label: L('Version', 'Версия'), type: { kind: 'string' }, danger: true },
  'Gamesession/@campaignid': { label: L('Campaign ID', 'ID кампании'), type: { kind: 'string' }, danger: true },
  'Gamesession/@mapseed': { label: L('Map seed', 'Сид карты'), type: { kind: 'string' }, danger: true },
  'Gamesession/@currentlocation': {
    label: L('Current location', 'Текущая локация'),
    type: { kind: 'string' },
    danger: true,
  },
  'map/@seed': { label: L('Seed', 'Сид'), type: { kind: 'string' }, danger: true },
  'map/@currentlocation': { label: L('Current location', 'Текущая локация'), type: { kind: 'int' }, danger: true },
  'map/@startlocation': { label: L('Start location', 'Стартовая локация'), type: { kind: 'int' }, danger: true },
  'map/@endlocations': { label: L('End locations', 'Конечные локации'), type: { kind: 'string' }, danger: true },
}

export function tagChain(el: XmlElement): string[] {
  const chain: string[] = []
  let cur: XmlElement | null = el
  while (cur) {
    chain.unshift(cur.tag)
    cur = cur.parent
  }
  return chain
}

export function lookupSchema(el: XmlElement, attrName: string): FieldSchema | undefined {
  const chain = tagChain(el)
  for (let depth = 1; depth <= chain.length; depth++) {
    const key = chain.slice(chain.length - depth).join('/') + '/@' + attrName
    const hit = SCHEMA[key]
    if (hit) return hit
  }
  return undefined
}
