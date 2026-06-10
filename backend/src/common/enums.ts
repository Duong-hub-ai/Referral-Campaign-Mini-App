// SQLite has no native enum support, so allowed values live here and are
// enforced in DTOs (class-validator) and services.

export const CAMPAIGN_STATUSES = ['ACTIVE', 'PAUSED'] as const;
export type CampaignStatus = (typeof CAMPAIGN_STATUSES)[number];

export const REFERRER_REWARD_TYPES = ['CREDIT', 'CASH'] as const;
export type ReferrerRewardType = (typeof REFERRER_REWARD_TYPES)[number];

export const REFEREE_REWARD_TYPES = ['DISCOUNT', 'CREDIT', 'NONE'] as const;
export type RefereeRewardType = (typeof REFEREE_REWARD_TYPES)[number];

export const REFERRAL_STATUSES = ['SIGNED_UP', 'QUALIFIED'] as const;
export type ReferralStatus = (typeof REFERRAL_STATUSES)[number];

export const REWARD_STATUSES = ['PENDING', 'APPROVED', 'PAID'] as const;
export type RewardStatus = (typeof REWARD_STATUSES)[number];

export const USER_ROLES = ['ADMIN', 'REFERRER'] as const;
export type UserRole = (typeof USER_ROLES)[number];
