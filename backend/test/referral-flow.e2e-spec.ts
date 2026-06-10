import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import * as bcrypt from 'bcryptjs';
import { execSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import * as request from 'supertest';

// The e2e suite runs against an isolated SQLite database so it never
// touches local dev data. DATABASE_URL must be set before AppModule loads.
process.env.DATABASE_URL = 'file:./test.db';

import { AppModule } from '../src/app.module';
import { appValidationPipe } from '../src/common/pipes/validation.pipe';
import { PrismaClientExceptionFilter } from '../src/common/filters/prisma-client-exception.filter';
import { PrismaService } from '../src/database/prisma.service';

describe('Referral flow (e2e)', () => {
  let app: INestApplication;
  let http: ReturnType<INestApplication['getHttpServer']>;
  let adminToken: string;

  beforeAll(async () => {
    // Reset by deleting the SQLite file, then recreate the schema.
    const dbDir = path.join(__dirname, '..', 'prisma');
    for (const file of ['test.db', 'test.db-journal']) {
      fs.rmSync(path.join(dbDir, file), { force: true });
    }
    execSync('npx prisma db push --skip-generate', {
      cwd: path.join(__dirname, '..'),
      env: { ...process.env, DATABASE_URL: 'file:./test.db' },
      stdio: 'inherit',
    });

    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    app.useGlobalPipes(appValidationPipe);
    app.useGlobalFilters(new PrismaClientExceptionFilter());
    await app.init();
    http = app.getHttpServer();

    // Create the admin account used throughout the suite.
    const prisma = app.get(PrismaService);
    await prisma.user.create({
      data: {
        email: 'admin@example.com',
        name: 'Admin',
        role: 'ADMIN',
        passwordHash: bcrypt.hashSync('admin123', 10),
      },
    });
  });

  afterAll(async () => {
    const prisma = app.get(PrismaService);
    await prisma.$disconnect();
    await app.close();
  });

  it('rejects unauthenticated and wrong-credential access', async () => {
    await request(http).get('/campaigns').expect(401);

    await request(http)
      .post('/auth/login')
      .send({ email: 'admin@example.com', password: 'wrong' })
      .expect(401);
  });

  it('runs the full campaign -> referrer -> visit -> signup -> qualify -> reward flow', async () => {
    // 0. Log in as admin
    const loginRes = await request(http)
      .post('/auth/login')
      .send({ email: 'admin@example.com', password: 'admin123' })
      .expect(200);
    adminToken = loginRes.body.accessToken;
    expect(loginRes.body.user.role).toBe('ADMIN');
    const auth = { Authorization: `Bearer ${adminToken}` };

    // 1. Create a campaign
    const campaignRes = await request(http)
      .post('/campaigns')
      .set(auth)
      .send({
        name: 'E2E Campaign',
        slug: 'e2e-campaign',
        referrerRewardType: 'CREDIT',
        referrerRewardValue: 20,
        refereeRewardType: 'DISCOUNT',
        refereeRewardValue: 5,
      })
      .expect(201);
    const campaignId = campaignRes.body.id;

    // 2. Add a referrer
    const referrerRes = await request(http)
      .post(`/campaigns/${campaignId}/referrers`)
      .set(auth)
      .send({ name: 'E2E Referrer', email: 'e2e-referrer@example.com' })
      .expect(201);
    const referralCode = referrerRes.body.referralCode;

    // 3. Resolve the public link (records a visit, no auth needed)
    const linkRes = await request(http)
      .get(`/referrals/e2e-campaign/${referralCode}`)
      .expect(200);
    expect(linkRes.body.campaign.name).toBe('E2E Campaign');
    expect(linkRes.body.referrer.name).toBe('E2E Referrer');

    // An invalid code must not resolve
    await request(http).get('/referrals/e2e-campaign/not-a-code').expect(404);

    // 4. Fraud checks on signup
    await request(http)
      .post(`/referrals/e2e-campaign/${referralCode}/signup`)
      .send({ name: 'Self Referrer', email: 'e2e-referrer@example.com' })
      .expect(400); // self-referral

    await request(http)
      .post(`/referrals/e2e-campaign/${referralCode}/signup`)
      .send({ name: 'Throwaway', email: 'x@mailinator.com' })
      .expect(400); // disposable email

    await request(http)
      .post(`/referrals/e2e-campaign/${referralCode}/signup`)
      .send({ name: '', email: 'not-an-email' })
      .expect(400); // DTO validation

    // 5. Sign up through the link
    const signupRes = await request(http)
      .post(`/referrals/e2e-campaign/${referralCode}/signup`)
      .send({ name: 'New User', email: 'new-user@example.com' })
      .expect(201);
    expect(signupRes.body.status).toBe('SIGNED_UP');
    const referralId = signupRes.body.id;

    // 6. Qualify the referral -> creates a PENDING reward (admin only)
    await request(http).post(`/admin/referrals/${referralId}/qualify`).expect(401);

    const qualifyRes = await request(http)
      .post(`/admin/referrals/${referralId}/qualify`)
      .set(auth)
      .expect(201);
    expect(qualifyRes.body.status).toBe('QUALIFIED');
    expect(qualifyRes.body.reward).toMatchObject({ status: 'PENDING', type: 'CREDIT', value: 20 });
    const rewardId = qualifyRes.body.reward.id;

    // Qualifying twice is rejected
    await request(http).post(`/admin/referrals/${referralId}/qualify`).set(auth).expect(409);

    // 7. Reward lifecycle: cannot pay before approval, then approve -> pay
    await request(http).post(`/admin/rewards/${rewardId}/pay`).set(auth).expect(409);

    const approveRes = await request(http).post(`/admin/rewards/${rewardId}/approve`).set(auth).expect(201);
    expect(approveRes.body.status).toBe('APPROVED');

    await request(http).post(`/admin/rewards/${rewardId}/approve`).set(auth).expect(409);

    const payRes = await request(http).post(`/admin/rewards/${rewardId}/pay`).set(auth).expect(201);
    expect(payRes.body.status).toBe('PAID');

    // The review queue reflects the paid reward
    const rewardsRes = await request(http).get('/admin/rewards?status=PAID').set(auth).expect(200);
    expect(rewardsRes.body.total).toBe(1);
    expect(rewardsRes.body.items[0]).toMatchObject({ id: rewardId, campaignName: 'E2E Campaign' });

    // 8. Stats are calculated from stored records (incl. unique visitors)
    const statsRes = await request(http).get(`/campaigns/${campaignId}/stats`).set(auth).expect(200);
    expect(statsRes.body).toMatchObject({ visits: 1, signups: 1, qualified: 1, conversionRate: 100 });
    expect(statsRes.body.uniqueVisitors).toBeGreaterThanOrEqual(0);

    // 9. Paginated referral listing with filters
    const listRes = await request(http)
      .get(`/campaigns/${campaignId}/referrals?status=QUALIFIED&page=1&limit=5`)
      .set(auth)
      .expect(200);
    expect(listRes.body.total).toBe(1);
    expect(listRes.body.items[0].email).toBe('new-user@example.com');

    // 10. Pausing the campaign blocks new signups
    await request(http).patch(`/campaigns/${campaignId}`).set(auth).send({ status: 'PAUSED' }).expect(200);
    await request(http)
      .post(`/referrals/e2e-campaign/${referralCode}/signup`)
      .send({ name: 'Late User', email: 'late-user@example.com' })
      .expect(409);
  });
});
