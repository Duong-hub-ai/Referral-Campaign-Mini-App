import type { Campaign } from '~/types'

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

export function formatReward(type: string, value: number): string {
  switch (type) {
    case 'CREDIT':
      return `$${value} credit`
    case 'CASH':
      return `$${value} cash`
    case 'DISCOUNT':
      return `${value}% discount`
    case 'NONE':
      return 'No reward'
    default:
      return `${value} ${type.toLowerCase()}`
  }
}

/** One-line reward summary, e.g. "Referrer: $25 credit · Friend: 10% discount". */
export function rewardSummary(campaign: Campaign): string {
  const referrer = `Referrer: ${formatReward(campaign.referrerRewardType, campaign.referrerRewardValue)}`
  const friend = `Friend: ${formatReward(campaign.refereeRewardType, campaign.refereeRewardValue)}`
  return `${referrer} · ${friend}`
}

export function referralLinkPath(campaignSlug: string, referralCode: string): string {
  return `/r/${campaignSlug}/${referralCode}`
}
