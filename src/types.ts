export type Role = 'user' | 'admin'

export type ResourceKind = 'model' | 'tool' | 'agent'

export type ResourceStatus = '正常' | '疑似失效' | '已下线'

export type PostCategory = 'discussion' | 'review' | 'news' | 'alert'
export type PostSort = 'latest' | 'views' | 'replies'

export type Visibility = 'public' | 'followers' | 'private'
export type ResourceSort = 'recommended' | 'checked' | 'name'

export type LinkCheckStatus = 'ok' | 'failed' | 'pending'

export interface LinkCheck {
  resourceId: string
  status: LinkCheckStatus
  checkedAt: string
  httpStatus?: number
  reason: string
}

export interface UserSettings {
  notifyReplies: boolean
  notifyFollowed: boolean
  notifyResourceChanges: boolean
  weeklyDigest: boolean
  defaultSort: ResourceSort
  defaultScenario: string
}

export type SubmissionStatus = 'pending' | 'approved' | 'rejected'

export type ReportStatus = 'open' | 'confirmed' | 'dismissed'

export type AccessRouteType = 'official' | 'cloud' | 'aggregator' | 'relay' | 'selfhost' | 'network'

export type AccessAvailability = 'domestic-direct' | 'needs-network' | 'self-hosted'

export type RiskLevel = '低' | '中' | '高'

export interface AccessRoute {
  id: string
  name: string
  type: AccessRouteType
  provider: string
  summary: string
  modelIds: string[]
  availability: AccessAvailability
  payment: string
  url?: string
  docsUrl?: string
  notes: string
  risk: RiskLevel
  lastChecked: string
  sourceName: string
  sourceUrl?: string
}

export type BillingType = 'free' | 'subscription' | 'token' | 'mixed'

export interface ResourceVersion {
  name: string
  note: string
  billing: BillingType
  price: string
}

export interface Recommendation {
  scenario: string
  resourceId: string
  version: string
  reason: string
}

export interface Resource {
  id: string
  kind: ResourceKind
  name: string
  provider: string
  category: string
  summary: string
  description: string
  tags: string[]
  scenarios: string[]
  officialUrl: string
  docsUrl?: string
  pricing: string
  priceNote: string
  platforms: string[]
  versions: ResourceVersion[]
  status: ResourceStatus
  lastChecked: string
  sourceName: string
  sourceUrl: string
  sourceDate: string
  featured?: boolean
}

export interface Doc {
  id: string
  category: string
  title: string
  summary: string
  content: string
  updatedAt: string
  tags: string[]
}

export interface Reply {
  id: string
  authorId: string
  authorName: string
  content: string
  createdAt: string
}

export interface Post {
  id: string
  category: PostCategory
  title: string
  content: string
  authorId: string
  authorName: string
  createdAt: string
  replies: Reply[]
  status: 'published' | 'hidden'
  reportCount: number
  views: number
  resourceId?: string
  sourceUrl?: string
  sourceDate?: string
  images?: string[]
}

export interface UserProfile {
  id: string
  name: string
  bio: string
  joinedAt: string
  postVisibility: Visibility
  favoritesVisibility: Visibility
  favoriteIds: string[]
  following: string[]
  settings: UserSettings
}

export interface SubmissionDraft {
  kind: ResourceKind
  name: string
  provider: string
  category: string
  summary: string
  description: string
  officialUrl: string
  pricing: string
  priceNote: string
  tags: string[]
  scenarios: string[]
  sourceName: string
  sourceUrl: string
}

export interface Submission extends SubmissionDraft {
  id: string
  submittedBy: string
  submittedByName: string
  createdAt: string
  status: SubmissionStatus
  rejectReason?: string
}

export interface Report {
  id: string
  targetType: 'resource' | 'post'
  targetId: string
  targetName: string
  reason: string
  reporterId: string
  reporterName: string
  createdAt: string
  status: ReportStatus
}

export type FeedbackCategory = 'bug' | 'content' | 'suggestion' | 'other'

export type FeedbackStatus = 'open' | 'resolved' | 'dismissed'

export interface FeedbackDraft {
  category: FeedbackCategory
  content: string
  pagePath?: string
  contact?: string
}

export interface Feedback extends FeedbackDraft {
  id: string
  submitterId: string
  submitterName: string
  createdAt: string
  status: FeedbackStatus
}

export interface AuditLog {
  id: string
  actorId: string
  actorName: string
  action: string
  target: string
  detail: string
  createdAt: string
}

export interface LeaderboardEntry {
  rank: number
  model: string
  maker: string
  score: string
  note?: string
}

export interface LeaderboardBoard {
  id: string
  name: string
  metric: string
  sourceName: string
  url: string
  backupUrl?: string
  backupLabel?: string
  note: string
  snapshotDate: string
  delayNote: string
  entries: LeaderboardEntry[]
}

export interface LeaderboardSource {
  id: string
  name: string
  url: string
  backupUrl?: string
  backupLabel?: string
  note: string
}

export interface PostDraft {
  category: PostCategory
  title: string
  content: string
  resourceId?: string
  sourceUrl?: string
  sourceDate?: string
  images?: string[]
}

export interface AppState {
  role: Role
  currentUserId?: string
  resources: Resource[]
  docs: Doc[]
  posts: Post[]
  submissions: Submission[]
  reports: Report[]
  feedback: Feedback[]
  logs: AuditLog[]
  compareIds: string[]
  users: UserProfile[]
  leaderboards: LeaderboardBoard[]
  leaderboardSources: LeaderboardSource[]
  alertMutedDate: string
}
