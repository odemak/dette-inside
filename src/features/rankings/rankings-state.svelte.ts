export type RankingTab = 'daily' | 'best' | 'total'

export const rankingsState = $state({
  activeTab: 'daily' as RankingTab,
})
