export type Locale = 'en' | 'ru'

export interface LText {
  en: string
  ru: string
}

export const VMSG = {
  expectBool: { en: 'expected True/False', ru: 'ожидается True/False' },
  expectEnum: { en: 'expected one of: ', ru: 'ожидается одно из: ' },
  expectInt: { en: 'expected an integer', ru: 'ожидается целое число' },
  expectNum: { en: 'expected a number', ru: 'ожидается число' },
  belowMin: { en: 'below minimum ', ru: 'меньше минимума ' },
  aboveMax: { en: 'above maximum ', ru: 'больше максимума ' },
  danger: {
    en: ': editing may break cross-references or compatibility',
    ru: ': правка может сломать кросс-ссылки или совместимость',
  },
} as const
