"use server";

import { Prisma, SubscriptionStatus } from "@prisma/client";
import { hash } from "bcryptjs";
import { z } from "zod";

import { createAbacateSubscriptionCheckout } from "@/lib/billing/abacatepay";
import { addDays } from "@/lib/billing/period";
import { sendWelcomeEmail } from "@/lib/email/send-welcome-email";
import { getPrisma } from "@/lib/prisma";
import { isValidSlug, normalizeSlug } from "@/lib/slug";
import { seedTenantDefaults } from "@/lib/tenant-seed";

const signupSchema = z.object({
  tenantName: z.string().trim().min(3, "Informe o nome do terreiro."),
  slug: z
    .string()
    .trim()
    .min(3, "Informe um slug válido.")
    .transform((value) => normalizeSlug(value))
    .refine((value) => isValidSlug(value), "Use letras, números e hífens."),
  responsibleName: z.string().trim().min(3, "Informe o nome do responsável."),
  email: z.string().trim().toLowerCase().email("Informe um e-mail válido."),
  password: z.string().min(8, "A senha precisa ter pelo menos 8 caracteres."),
  plan: z.enum(["basico", "profissional", "premium"])
});

type SignupInput = z.input<typeof signupSchema>;

export type SignupActionState =
  | {
      ok: true;
      redirectUrl: string;
    }
  | {
      ok: false;
      error: string;
      fieldErrors?: Partial<Record<keyof SignupInput, string>>;
    };

function planNameFromSlug(plan: SignupInput["plan"]) {
  const planNames = {
    basico: "Basico",
    profissional: "Profissional",
    premium: "Premium"
  } satisfies Record<SignupInput["plan"], string>;

  return planNames[plan];
}

function appUrl() {
  return (process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
}

export async function createTenantSignupAction(
  input: SignupInput
): Promise<SignupActionState> {
  const parsed = signupSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      error: "Revise os dados do cadastro.",
      fieldErrors: parsed.error.issues.reduce<Partial<Record<keyof SignupInput, string>>>(
        (errors, issue) => {
          const field = issue.path[0] as keyof SignupInput | undefined;

          if (field) {
            errors[field] = issue.message;
          }

          return errors;
        },
        {}
      )
    };
  }

  const prisma = getPrisma();
  const data = parsed.data;
  const planName = planNameFromSlug(data.plan);
  const passwordHash = await hash(data.password, 12);
  const now = new Date();
  const trialEndsAt = addDays(now, 14);

  try {
    const existingTenant = await prisma.tenant.findUnique({
      where: {
        slug: data.slug
      },
      select: {
        id: true
      }
    });

    if (existingTenant) {
      return {
        ok: false,
        error: "Este endereço já está em uso.",
        fieldErrors: {
          slug: "Escolha outro endereço para a casa."
        }
      };
    }

    const plan = await prisma.plan.findFirst({
      where: {
        name: planName,
        active: true
      },
      select: {
        id: true,
        abacateProductId: true
      }
    });

    if (!plan) {
      return {
        ok: false,
        error: "Plano não encontrado. Rode o seed antes de cadastrar um tenant."
      };
    }

    const result = await prisma.$transaction(async (tx) => {
      const tenant = await tx.tenant.create({
        data: {
          slug: data.slug,
          name: data.tenantName,
          active: true,
          suspended: false,
          trialEndsAt
        }
      });

      const { adminRole } = await seedTenantDefaults(tx, tenant.id);

      const user = await tx.user.create({
        data: {
          tenantId: tenant.id,
          name: data.responsibleName,
          email: data.email,
          passwordHash,
          active: true
        }
      });

      await tx.userRole.create({
        data: {
          tenantId: tenant.id,
          userId: user.id,
          roleId: adminRole.id
        }
      });

      await tx.subscription.create({
        data: {
          tenantId: tenant.id,
          planId: plan.id,
          abacateSubscriptionId: `trial_${tenant.id}_subscription`,
          abacateCustomerId: `trial_${tenant.id}_customer`,
          status: SubscriptionStatus.TRIALING,
          currentPeriodStart: now,
          currentPeriodEnd: trialEndsAt
        }
      });

      return {
        tenant,
        user
      };
    });

    const loginUrl = `${appUrl()}/${result.tenant.slug}/login?created=1`;
    const checkout = await createAbacateSubscriptionCheckout({
      customer: {
        email: result.user.email,
        name: result.user.name
      },
      tenant: {
        id: result.tenant.id,
        slug: result.tenant.slug
      },
      plan: {
        productId: plan.abacateProductId
      },
      returnUrl: loginUrl,
      completionUrl: `${appUrl()}/${result.tenant.slug}/dashboard?onboarding=1`
    });

    await prisma.subscription.update({
      where: {
        tenantId: result.tenant.id
      },
      data: {
        abacateCustomerId: checkout.customer.id,
        abacateSubscriptionId: checkout.checkout.id
      }
    });

    void sendWelcomeEmail({
      to: result.user.email,
      tenantName: result.tenant.name,
      responsibleName: result.user.name,
      loginUrl
    }).catch((error) => {
      console.error("welcome_email_failed", error);
    });

    return {
      ok: true,
      redirectUrl: checkout.checkout.url
    };
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2021") {
      return {
        ok: false,
        error: "Banco ainda não preparado. Aplique as migrações antes do cadastro."
      };
    }

    if (error instanceof Error) {
      return {
        ok: false,
        error: error.message
      };
    }

    throw error;
  }
}
