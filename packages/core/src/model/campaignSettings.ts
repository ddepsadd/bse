import type { LText } from './l10n.ts'

export const WORLD_HOSTILITY = ['Low', 'Medium', 'High', 'Hellish'] as const
export const STARTING_BALANCE = ['Low', 'Medium', 'High'] as const
export const PATDOWN_PROBABILITY = ['Off', 'Low', 'Medium', 'High'] as const
export const START_ITEM_SET = ['minimal', 'normal', 'rich'] as const

export interface HostilityEffects {
  extraEventManagerDifficulty: number
  levelDifficultyMultiplier: number
}

export const HOSTILITY_TABLE: Record<string, HostilityEffects> = {
  Low: { extraEventManagerDifficulty: -15, levelDifficultyMultiplier: 0.6 },
  Medium: { extraEventManagerDifficulty: 0, levelDifficultyMultiplier: 1.0 },
  High: { extraEventManagerDifficulty: 20, levelDifficultyMultiplier: 1.6 },
  Hellish: { extraEventManagerDifficulty: 60, levelDifficultyMultiplier: 10.0 },
}

export const HOSTILITY_WARNING: LText = {
  en:
    'WorldHostility expands into LevelDifficultyMultiplier, baked into connection@difficulty at map generation. ' +
    'Editing it is NOT retroactive for existing levels — only ExtraEventManagerDifficulty applies live.',
  ru:
    'WorldHostility разворачивается в LevelDifficultyMultiplier, запечённый в connection@difficulty при генерации карты. ' +
    'Правка НЕ ретроактивна к уже существующим уровням — живьём применяется только ExtraEventManagerDifficulty.',
}
