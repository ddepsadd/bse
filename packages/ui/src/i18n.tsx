import { createContext, useContext } from 'react'
import type { Locale } from '@bse/core'

const KEY = 'bse-lang'

export function loadLocale(): Locale {
  try {
    const v = localStorage.getItem(KEY)
    if (v === 'en' || v === 'ru') return v
  } catch {
    /* storage unavailable */
  }
  return 'en'
}

export function saveLocale(loc: Locale): void {
  try {
    localStorage.setItem(KEY, loc)
  } catch {
    /* storage unavailable */
  }
}

const STRINGS = {
  tagline: {
    en: 'lossless save editor — the file never leaves this machine',
    ru: 'lossless save editor — файл не покидает эту машину',
  },
  noEdits: { en: 'no edits', ru: 'нет правок' },
  editsCount: { en: (n: number) => `${n} edits`, ru: (n: number) => `правок: ${n}` },
  formattingChanged: { en: 'formatting changed', ru: 'изменено форматирование' },
  saveBak: { en: 'Save (.bak)', ru: 'Сохранить (.bak)' },
  saveAs: { en: 'Save as…', ru: 'Сохранить как…' },
  exportSave: { en: 'Export .save', ru: 'Экспортировать .save' },
  close: { en: '✕ Close', ru: '✕ Закрыть' },
  closeTitle: { en: 'Close this file and open another', ru: 'Закрыть файл и открыть другой' },
  noPathHint: {
    en: 'file opened without a path — use "Save as…"',
    ru: 'файл открыт без пути — используй «Сохранить как…»',
  },
  saved: { en: 'saved', ru: 'сохранено' },
  savedBackup: { en: (p: string) => `saved · backup: ${p}`, ru: (p: string) => `сохранено · бэкап: ${p}` },
  savedTo: { en: (p: string) => `saved: ${p}`, ru: (p: string) => `сохранено: ${p}` },
  errorPrefix: { en: 'error: ', ru: 'ошибка: ' },
  confirmClose: {
    en: 'There are unsaved edits. Close the file without saving?',
    ru: 'Есть несохранённые правки. Закрыть файл без сохранения?',
  },
  dropHere: { en: 'Drop a', ru: 'Перетащи' },
  dropHereTail: { en: 'here, or', ru: 'сюда, или' },
  openFile: { en: 'Open file…', ru: 'Открыть файл…' },
  selfTestNote: {
    en: 'A self-test runs on load: the container and XML must reassemble byte-for-byte, otherwise the editor refuses to work with the file.',
    ru: 'При загрузке выполняется self-test: контейнер и XML обязаны собираться байт-в-байт, иначе редактор откажется работать с файлом.',
  },
  loadingEditor: { en: 'Loading editor…', ru: 'Загрузка редактора…' },
  tabSettings: { en: 'Settings', ru: 'Настройки' },
  tabEconomy: { en: 'Economy', ru: 'Экономика' },
  tabCrew: { en: 'Crew', ru: 'Экипаж' },
  tabMap: { en: 'Map', ru: 'Карта' },
  tabInspector: { en: 'Inspector', ru: 'Инспектор' },
  tabDiff: { en: 'Diff', ru: 'Дифф' },
  tabIssues: { en: 'Checks', ru: 'Проверки' },
  themeAuto: { en: 'Auto', ru: 'Авто' },
  themeLight: { en: 'Light', ru: 'Светлая' },
  themeDark: { en: 'Dark', ru: 'Тёмная' },

  secDifficulty: { en: 'Difficulty', ru: 'Сложность' },
  secMultipliers: { en: 'Multipliers', ru: 'Множители' },
  secStart: { en: 'Start', ru: 'Старт' },
  step: { en: 'step', ru: 'шаг' },
  csMissing: {
    en: 'campaignsettings not found in this save',
    ru: 'campaignsettings не найден в этом сейве',
  },
  diffEmpty: {
    en: 'No edits — the save is identical to the original.',
    ru: 'Правок нет — сейв идентичен оригиналу.',
  },
  colType: { en: 'Type', ru: 'Тип' },
  colPath: { en: 'Path', ru: 'Путь' },
  colAttr: { en: 'Attribute', ru: 'Атрибут' },
  colBefore: { en: 'Before', ru: 'Было' },
  colAfter: { en: 'After', ru: 'Стало' },
  attrAdded: { en: '(added)', ru: '(добавлен)' },
  issuesEmpty: {
    en: 'No issues. Edits pass schema checks.',
    ru: 'Замечаний нет. Правки проходят проверки схемы.',
  },
  colLevel: { en: 'Level', ru: 'Уровень' },
  colValue: { en: 'Value', ru: 'Значение' },
  colMessage: { en: 'Message', ru: 'Сообщение' },

  wallet: { en: 'Wallet', ru: 'Кошелёк' },
  crewBank: { en: 'Crew bank', ru: 'Банк экипажа' },
  rewardDist: { en: 'Reward distribution, %', ru: 'Распределение наград, %' },
  stores: { en: (n: number) => `Stores (${n})`, ru: (n: number) => `Магазины (${n})` },
  colLocation: { en: 'Location', ru: 'Локация' },
  colBalance: { en: 'Balance', ru: 'Баланс' },
  colPriceMod: { en: 'Price mod.', ru: 'Мод. цен' },
  colStock: { en: 'Stock', ru: 'Сток' },
  stockItems: { en: (n: number) => `${n} items`, ru: (n: number) => `${n} позиций` },

  crewEmpty: {
    en: 'No characters in this save. In MP campaigns player progression is stored outside this file — only bots live here.',
    ru: 'Персонажей в сейве нет. В MP-кампании прокачка живых игроков хранится вне этого файла — здесь только боты.',
  },
  xp: { en: 'Experience', ru: 'Опыт' },
  salary: { en: 'Salary', ru: 'Зарплата' },
  talentPoints: { en: 'Extra talent points', ru: 'Доп. очки талантов' },
  skills: { en: 'Skills', ru: 'Скиллы' },
  talents: { en: 'Talents', ru: 'Таланты' },
  afflictions: { en: 'Afflictions', ru: 'Афликции' },
  reserve: { en: 'reserve', ru: 'резерв' },

  radiation: { en: 'Radiation', ru: 'Радиация' },
  radEnabled: { en: 'Enabled', ru: 'Включена' },
  radAmount: { en: 'Amount', ru: 'Уровень' },
  bakedDifficulty: { en: 'Baked level difficulty', ru: 'Запечённая сложность уровней' },
  bakedHint: {
    en: (n: number, mn: string, mx: string, avg: string) =>
      `${n} connections: min ${mn} · max ${mx} · avg ${avg}. These values were baked at map generation from LevelDifficultyMultiplier (Low ×0.6 / Medium ×1 / High ×1.6 / Hellish ×10) and are NOT recomputed when WorldHostility changes. The retroactive fix is to rescale them here: e.g. Medium→High is a factor of ×1.6.`,
    ru: (n: number, mn: string, mx: string, avg: string) =>
      `${n} connections: min ${mn} · max ${mx} · avg ${avg}. Эти значения запеклись при генерации карты из LevelDifficultyMultiplier (Low ×0.6 / Medium ×1 / High ×1.6 / Hellish ×10) и НЕ пересчитываются при смене WorldHostility. Ретроактивный фикс — домножить их здесь: например, для перехода Medium→High фактор ×1.6.`,
  },
  rescaleLabel: { en: 'Multiply all difficulty by', ru: 'Домножить все difficulty на' },
  rescaleBtn: { en: 'Recalculate', ru: 'Пересчитать' },
  rescaleBadFactor: {
    en: 'factor must be a positive number',
    ru: 'фактор должен быть положительным числом',
  },
  rescaleResult: {
    en: (c: number, hi: number, lo: number) => `changed ${c}, clamped to 100: ${hi}, to 0: ${lo}`,
    ru: (c: number, hi: number, lo: number) => `изменено ${c}, клампов на 100: ${hi}, на 0: ${lo}`,
  },
  showConnections: {
    en: (n: number) => `▸ show all connections (${n})`,
    ru: (n: number) => `▸ показать все connections (${n})`,
  },
  hideConnections: { en: '▾ hide connections', ru: '▾ скрыть connections' },
  locations: { en: (n: number) => `Locations (${n})`, ru: (n: number) => `Локации (${n})` },
  colName: { en: 'Name', ru: 'Имя' },
  colLocType: { en: 'Type', ru: 'Тип' },
  colDiscovered: { en: 'Discovered', ru: 'Открыта' },
  colReputation: { en: 'Reputation', ru: 'Репутация' },
  colFaction: { en: 'Faction', ru: 'Фракция' },
  mapMissing: { en: 'map not found', ru: 'map не найден' },

  searchPlaceholder: {
    en: 'search tag / attribute / value…  (e.g. WorldHostility, detonator, reputation)',
    ru: 'поиск по тегу / атрибуту / значению…  (например: WorldHostility, detonator, reputation)',
  },
  matches: { en: (n: number) => `matches: ${n}`, ru: (n: number) => `совпадений: ${n}` },
  matchesCapped: {
    en: (cap: number) => ` (first ${cap} highlighted)`,
    ru: (cap: number) => ` (подсвечены первые ${cap})`,
  },
  collapse: { en: 'collapse', ru: 'свернуть' },
  expand: { en: 'expand', ru: 'развернуть' },

  rawChars: { en: 'chars', ru: 'chars' },
  rawUnsaved: { en: 'unsaved text edits', ru: 'есть несохранённые правки текста' },
  rawNotLossless: {
    en: 'internal error: reparse is not lossless, edit rejected',
    ru: 'внутренняя ошибка: репарс не lossless, правка отклонена',
  },
  rawReset: { en: 'Reset', ru: 'Сбросить' },
  rawApply: { en: 'Apply to tree', ru: 'Применить в дерево' },

  dangerHint: {
    en: '⚠ danger: may break the save',
    ru: '⚠ danger: может сломать сейв',
  },
}

export type StrKey = keyof typeof STRINGS

export interface I18n {
  locale: Locale
  t: <K extends StrKey>(key: K) => (typeof STRINGS)[K]['en']
}

export function makeI18n(locale: Locale): I18n {
  return { locale, t: key => STRINGS[key][locale] }
}

export const I18nContext = createContext<I18n>(makeI18n('en'))

export function useI18n(): I18n {
  return useContext(I18nContext)
}
