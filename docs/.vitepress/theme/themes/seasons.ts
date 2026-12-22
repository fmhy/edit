export type SeasonalThemeId = 'june' | 'halloween' | 'christmas'

export interface SeasonalWindow {
  id: SeasonalThemeId
  /** 0-indexed month (5 = June, 9 = October, 11 = December) */
  month: number
}

export const SEASONAL_WINDOWS: readonly SeasonalWindow[] = [
  { id: 'june', month: 5 },
  { id: 'halloween', month: 9 },
  { id: 'christmas', month: 11 }
]

export interface ActiveSeason {
  id: SeasonalThemeId
  /** Year-scoped key (e.g. "halloween:2026") so dismissals expire next year */
  key: string
}

export function getActiveSeason(date = new Date()): ActiveSeason | null {
  const month = date.getMonth()
  const match = SEASONAL_WINDOWS.find((window) => window.month === month)
  if (!match) return null

  return {
    id: match.id,
    key: `${match.id}:${date.getFullYear()}`
  }
}
