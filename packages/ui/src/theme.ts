export type ThemePref = 'auto' | 'light' | 'dark' | 'latte' | 'frappe' | 'mocha'

export const THEME_PREFS: readonly ThemePref[] = ['auto', 'light', 'dark', 'latte', 'frappe', 'mocha']

const DARK = new Set(['dark', 'frappe', 'mocha'])
const KEY = 'bse-theme'

export function loadThemePref(): ThemePref {
  try {
    const v = localStorage.getItem(KEY)
    if (v && THEME_PREFS.includes(v as ThemePref)) return v as ThemePref
  } catch {
    /* storage unavailable */
  }
  return 'auto'
}

export function saveThemePref(pref: ThemePref): void {
  try {
    localStorage.setItem(KEY, pref)
  } catch {
    /* storage unavailable */
  }
}

export function resolveTheme(pref: ThemePref): { id: string; dark: boolean } {
  let id: string = pref
  if (pref === 'auto') {
    id = window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  }
  return { id, dark: DARK.has(id) }
}

export function applyTheme(pref: ThemePref): { id: string; dark: boolean } {
  const r = resolveTheme(pref)
  document.documentElement.dataset.theme = r.id
  return r
}
