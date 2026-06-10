import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { createHash } from 'crypto';

const prisma = new PrismaClient();

function visitorId(seed: string): string {
  return createHash('sha256').update(seed).digest('hex').slice(0, 16);
}

async function main() {
  // Idempotent seed: wipe existing data first (dev convenience only).
  await prisma.reward.deleteMany();
  await prisma.referral.deleteMany();
  await prisma.referralVisit.deleteMany();
  await prisma.campaignReferrer.deleteMany();
  await prisma.user.deleteMany();
  await prisma.referrer.deleteMany();
  await prisma.campaign.deleteMany();

  const springPromo = await prisma.campaign.create({
    data: {
      name: 'Spring Promo 2026',
      slug: 'spring-promo',
      status: 'ACTIVE',
      referrerRewardType: 'CREDIT',
      referrerRewardValue: 25,
      refereeRewardType: 'DISCOUNT',
      refereeRewardValue: 10,
    },
  });

  const proLaunch = await prisma.campaign.create({
    data: {
      name: 'Pro Plan Launch',
      slug: 'pro-plan-launch',
      status: 'PAUSED',
      referrerRewardType: 'CASH',
      referrerRewardValue: 50,
      refereeRewardType: 'CREDIT',
      refereeRewardValue: 15,
    },
  });

  const [alice, marco, priya, daniel] = await Promise.all([
    prisma.referrer.create({
      data: { name: 'Alice Nguyen', email: 'alice@example.com', referralCode: 'alice2026' },
    }),
    prisma.referrer.create({
      data: { name: 'Marco Silva', email: 'marco@example.com', referralCode: 'marco88' },
    }),
    prisma.referrer.create({
      data: { name: 'Priya Patel', email: 'priya@example.com', referralCode: 'priya-x1' },
    }),
    prisma.referrer.create({
      data: { name: 'Daniel Kim', email: 'daniel@example.com', referralCode: 'dankim7' },
    }),
  ]);

  // Login accounts: one admin and two referrer-portal users.
  await prisma.user.createMany({
    data: [
      {
        email: 'admin@example.com',
        name: 'Admin',
        role: 'ADMIN',
        passwordHash: bcrypt.hashSync('admin123', 10),
      },
      {
        email: 'alice@example.com',
        name: 'Alice Nguyen',
        role: 'REFERRER',
        referrerId: alice.id,
        passwordHash: bcrypt.hashSync('referrer123', 10),
      },
      {
        email: 'marco@example.com',
        name: 'Marco Silva',
        role: 'REFERRER',
        referrerId: marco.id,
        passwordHash: bcrypt.hashSync('referrer123', 10),
      },
    ],
  });

  await prisma.campaignReferrer.createMany({
    data: [
      { campaignId: springPromo.id, referrerId: alice.id },
      { campaignId: springPromo.id, referrerId: marco.id },
      { campaignId: springPromo.id, referrerId: priya.id },
      { campaignId: proLaunch.id, referrerId: marco.id },
      { campaignId: proLaunch.id, referrerId: daniel.id },
    ],
  });

  // Referral visits: some visitors open the link more than once, so total
  // visits > unique visitors.
  const visitSpecs: Array<{ campaignId: string; referrerId: string; visitor: string; opens: number }> = [
    { campaignId: springPromo.id, referrerId: alice.id, visitor: 'visitor-a', opens: 3 },
    { campaignId: springPromo.id, referrerId: alice.id, visitor: 'visitor-b', opens: 2 },
    { campaignId: springPromo.id, referrerId: alice.id, visitor: 'visitor-c', opens: 4 },
    { campaignId: springPromo.id, referrerId: marco.id, visitor: 'visitor-d', opens: 3 },
    { campaignId: springPromo.id, referrerId: marco.id, visitor: 'visitor-e', opens: 3 },
    { campaignId: springPromo.id, referrerId: priya.id, visitor: 'visitor-f', opens: 4 },
    { campaignId: proLaunch.id, referrerId: marco.id, visitor: 'visitor-g', opens: 5 },
    { campaignId: proLaunch.id, referrerId: daniel.id, visitor: 'visitor-h', opens: 3 },
  ];
  await prisma.referralVisit.createMany({
    data: visitSpecs.flatMap((spec) =>
      Array.from({ length: spec.opens }, () => ({
        campaignId: spec.campaignId,
        referrerId: spec.referrerId,
        visitorId: visitorId(spec.visitor),
      })),
    ),
  });

  const daysAgo = (days: number) => new Date(Date.now() - days * 24 * 60 * 60 * 1000);

  const referralRows = [
    {
      campaignId: springPromo.id,
      referrerId: alice.id,
      name: 'Bob Tran',
      email: 'bob@example.com',
      status: 'QUALIFIED',
      createdAt: daysAgo(12),
      qualifiedAt: daysAgo(9),
      rewardStatus: 'PAID',
    },
    {
      campaignId: springPromo.id,
      referrerId: alice.id,
      name: 'Carla Mendes',
      email: 'carla@example.com',
      status: 'QUALIFIED',
      createdAt: daysAgo(10),
      qualifiedAt: daysAgo(6),
      rewardStatus: 'APPROVED',
    },
    {
      campaignId: springPromo.id,
      referrerId: marco.id,
      name: 'David Okafor',
      email: 'david@example.com',
      status: 'SIGNED_UP',
      createdAt: daysAgo(5),
    },
    {
      campaignId: springPromo.id,
      referrerId: priya.id,
      name: 'Emma Larsson',
      email: 'emma@example.com',
      status: 'SIGNED_UP',
      createdAt: daysAgo(2),
    },
    {
      campaignId: proLaunch.id,
      referrerId: marco.id,
      name: 'Felix Wagner',
      email: 'felix@example.com',
      status: 'QUALIFIED',
      createdAt: daysAgo(20),
      qualifiedAt: daysAgo(15),
      rewardStatus: 'PENDING',
    },
    {
      campaignId: proLaunch.id,
      referrerId: daniel.id,
      name: 'Grace Liu',
      email: 'grace@example.com',
      status: 'SIGNED_UP',
      createdAt: daysAgo(18),
    },
  ];

  for (const { rewardStatus, ...row } of referralRows) {
    const referral = await prisma.referral.create({ data: row });

    if (row.status === 'QUALIFIED' && rewardStatus) {
      const campaign = row.campaignId === springPromo.id ? springPromo : proLaunch;
      await prisma.reward.create({
        data: {
          referralId: referral.id,
          status: rewardStatus,
          type: campaign.referrerRewardType,
          value: campaign.referrerRewardValue,
          approvedAt: rewardStatus !== 'PENDING' ? daysAgo(4) : null,
          paidAt: rewardStatus === 'PAID' ? daysAgo(2) : null,
        },
      });
    }
  }

  console.log('Seed complete: 2 campaigns, 4 referrers, 3 users, 27 visits, 6 referrals, 3 rewards');
  console.log('Logins: admin@example.com/admin123 · alice@example.com/referrer123 · marco@example.com/referrer123');
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
