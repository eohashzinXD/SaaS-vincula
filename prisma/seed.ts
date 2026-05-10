import { PrismaClient, SubscriptionStatus } from "@prisma/client";
import { hash } from "bcryptjs";

import { seedTenantDefaults } from "../src/lib/tenant-seed";

const prisma = new PrismaClient();

const saltRounds = 12;

const plans = [
  {
    name: "Basico",
    abacateProductId: "vincula_basico",
    abacatePriceId: "vincula_basico_monthly",
    maxUsers: 30,
    maxStorage: 500,
    hasPointsModule: true,
    hasAmaci: true,
    hasPushNotif: false,
    price: "49.00",
    interval: "month"
  },
  {
    name: "Profissional",
    abacateProductId: "vincula_profissional",
    abacatePriceId: "vincula_profissional_monthly",
    maxUsers: 100,
    maxStorage: 2048,
    hasPointsModule: true,
    hasAmaci: true,
    hasPushNotif: false,
    price: "99.00",
    interval: "month"
  },
  {
    name: "Premium",
    abacateProductId: "vincula_premium",
    abacatePriceId: "vincula_premium_monthly",
    maxUsers: -1,
    maxStorage: 10240,
    hasPointsModule: true,
    hasAmaci: true,
    hasPushNotif: true,
    price: "199.00",
    interval: "month"
  }
] as const;

function addDays(date: Date, days: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

async function main() {
  const seedAdminEmail =
    process.env.SEED_ADMIN_EMAIL ?? process.env.SUPER_ADMIN_EMAIL ?? "admin@vincula.local";
  const superAdminEmail = process.env.SUPER_ADMIN_EMAIL ?? seedAdminEmail;
  const seedAdminPassword = process.env.SEED_ADMIN_PASSWORD ?? "Admin@123456";
  const seedAdminName = process.env.SEED_ADMIN_NAME ?? "Administrador Víncula";
  const seedTenantSlug = process.env.SEED_TENANT_SLUG ?? "demo-vincula";
  const passwordHash = await hash(seedAdminPassword, saltRounds);

  const seededPlans = await Promise.all(
    plans.map((plan) =>
      prisma.plan.upsert({
        where: {
          abacatePriceId: plan.abacatePriceId
        },
        update: {
          name: plan.name,
          abacateProductId: plan.abacateProductId,
          maxUsers: plan.maxUsers,
          maxStorage: plan.maxStorage,
          hasPointsModule: plan.hasPointsModule,
          hasAmaci: plan.hasAmaci,
          hasPushNotif: plan.hasPushNotif,
          price: plan.price,
          interval: plan.interval,
          active: true
        },
        create: {
          ...plan,
          active: true
        }
      })
    )
  );

  const professionalPlan = seededPlans.find((plan) => plan.name === "Profissional");

  if (!professionalPlan) {
    throw new Error("Plano Profissional nao foi criado.");
  }

  await prisma.platformAdmin.upsert({
    where: {
      email: superAdminEmail
    },
    update: {
      name: seedAdminName,
      passwordHash,
      active: true
    },
    create: {
      email: superAdminEmail,
      name: seedAdminName,
      passwordHash,
      active: true
    }
  });

  const now = new Date();
  const trialEndsAt = addDays(now, 14);

  const tenant = await prisma.tenant.upsert({
    where: {
      slug: seedTenantSlug
    },
    update: {
      name: "Terreiro Demo Víncula",
      active: true,
      suspended: false,
      suspendedAt: null,
      suspendedReason: null,
      trialEndsAt
    },
    create: {
      slug: seedTenantSlug,
      name: "Terreiro Demo Víncula",
      active: true,
      suspended: false,
      trialEndsAt
    }
  });

  const { adminRole } = await seedTenantDefaults(prisma, tenant.id);

  const tenantAdmin = await prisma.user.upsert({
    where: {
      tenantId_email: {
        tenantId: tenant.id,
        email: "admin@demo.local"
      }
    },
    update: {
      name: "Admin Demo",
      passwordHash,
      active: true
    },
    create: {
      tenantId: tenant.id,
      name: "Admin Demo",
      email: "admin@demo.local",
      passwordHash,
      active: true
    }
  });

  await prisma.userRole.upsert({
    where: {
      userId_roleId: {
        userId: tenantAdmin.id,
        roleId: adminRole.id
      }
    },
    update: {
      tenantId: tenant.id
    },
    create: {
      tenantId: tenant.id,
      userId: tenantAdmin.id,
      roleId: adminRole.id
    }
  });

  await prisma.subscription.upsert({
    where: {
      tenantId: tenant.id
    },
    update: {
      planId: professionalPlan.id,
      status: SubscriptionStatus.TRIALING,
      currentPeriodStart: now,
      currentPeriodEnd: trialEndsAt,
      cancelAtPeriodEnd: false,
      canceledAt: null
    },
    create: {
      tenantId: tenant.id,
      planId: professionalPlan.id,
      abacateSubscriptionId: `seed_${tenant.slug}_subscription`,
      abacateCustomerId: `seed_${tenant.slug}_customer`,
      status: SubscriptionStatus.TRIALING,
      currentPeriodStart: now,
      currentPeriodEnd: trialEndsAt
    }
  });

  console.log("Seed concluido.");
  console.log(`Super admin: ${superAdminEmail} / ${seedAdminPassword}`);
  console.log(`Tenant demo: /${tenant.slug}/login`);
  console.log(`Admin tenant demo: admin@demo.local / ${seedAdminPassword}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
