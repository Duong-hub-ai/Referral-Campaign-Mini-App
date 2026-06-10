export type CampaignStatus = 'ACTIVE' | 'PAUSED'
export type ReferrerRewardType = 'CREDIT' | 'CASH'
export type RefereeRewardType = 'DISCOUNT' | 'CREDIT' | 'NONE'
export type ReferralStatus = 'SIGNED_UP' | 'QUALIFIED'
export type RewardStatus = 'PENDING' | 'APPROVED' | 'PAID'
export type UserRole = 'ADMIN' | 'REFERRER'

export interface User {
  id: string
  email: string
  name: string
  role: UserRole
  referrerId: string | null
}

export interface AuthResponse {
  accessToken: string
  user: User
}

export interface Paginated<T> {
  items: T[]
  total: number
  page: number
  limit: number
  totalPages: number
}

export interface Campaign {
  id: string
  name: string
  slug: string
  status: CampaignStatus
  referrerRewardType: ReferrerRewardType
  referrerRewardValue: number
  refereeRewardType: RefereeRewardType
  refereeRewardValue: number
  createdAt: string
  updatedAt: string
  _count?: {
    referrals: number
    campaignReferrers: number
  }
}

export interface CampaignStats {
  visits: number
  uniqueVisitors: number
  signups: number
  qualified: number
  pendingRewards: number
  conversionRate: number
}

export interface Referrer {
  id: string
  name: string
  email: string
  referralCode: string
  assignedAt?: string
  visits?: number
  referrals?: number
}

export interface Reward {
  id: string
  status: RewardStatus
  type: string
  value: number
}

export interface RewardListItem extends Reward {
  createdAt: string
  approvedAt: string | null
  paidAt: string | null
  referralName: string
  referralEmail: string
  campaignName: string
  referrerName: string
  referrerEmail: string
}

export interface PortalCampaign {
  id: string
  name: string
  slug: string
  status: CampaignStatus
  referrerRewardType: ReferrerRewardType
  referrerRewardValue: number
  linkPath: string
  visits: number
  signups: number
  qualified: number
}

export interface PortalReward extends Reward {
  createdAt: string
  approvedAt: string | null
  paidAt: string | null
  referralName: string
  campaignName: string
}

export interface PortalData {
  referrer: {
    id: string
    name: string
    email: string
    referralCode: string
  }
  campaigns: PortalCampaign[]
  rewards: PortalReward[]
}

export interface Referral {
  id: string
  name: string
  email: string
  status: ReferralStatus
  createdAt: string
  qualifiedAt: string | null
  referrerName: string
  reward: Reward | null
}

export interface ReferralLinkInfo {
  campaign: {
    name: string
    slug: string
    status: CampaignStatus
    refereeRewardType: RefereeRewardType
    refereeRewardValue: number
  }
  referrer: {
    name: string
  }
}

export interface CreateCampaignPayload {
  name: string
  slug: string
  status: CampaignStatus
  referrerRewardType: ReferrerRewardType
  referrerRewardValue: number
  refereeRewardType: RefereeRewardType
  refereeRewardValue: number
}
