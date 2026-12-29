import type { UserSettings } from '../types'

export function defaultUserSettings(): UserSettings {
  return {
    notifyReplies: true,
    notifyFollowed: true,
    notifyResourceChanges: true,
    weeklyDigest: false,
    defaultSort: 'recommended',
    defaultScenario: '写作',
  }
}
