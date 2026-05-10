import { NextResponse } from "next/server";
import { BillingEventStatus, Prisma, SubscriptionStatus } from "@prisma/client";

import { addMonths } from "@/lib/billing/period";
import { verifyAbacateWebhookSignature } from "@/lib/billing/abacatepay";
import { getPrisma } from "@/lib/prisma";

type AbacateWebhookPayload = {
  id?: string;
  event?: string;
  apiVersion?: number;
  devMode?: boolean;
  data?: {
    id?: string;
    checkout?: {
      id?: string;
      externalId?: string | null;
      customerId?: string | null;
      amount?: number | null;
      paidAmount?: number | null;
      status?: string | null;
      updatedAt?: string;
    };
    subscription?: {
      id?: string;
      externalId?: string | null;
      customerId?: string | null;
      status?: string | null;
      currentPeriodStart?: string;
      currentPeriodEnd?: string;
    };
    customer?: {
      id?: string;
      email?: string;
    } | null;
    externalId?: string | null;
    customerId?: string | null;
    amount?: number | null;
    paidAmount?: number | null;
    status?: string | null;
    updatedAt?: string;
  };
};

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function json(status: number, body: unknown) {
  return NextResponse.json(body, { status });
}

function eventStatus(event: string): BillingEventStatus {
  if (
    event === "billing.paid" ||
    event === "checkout.completed" ||
    event === "subscription.completed" ||
    event === "subscription.renewed"
  ) {
    return BillingEventStatus.PAID;
  }

  if (event === "billing.failed" || event === "checkout.disputed") {
    return BillingEventStatus.FAILED;
  }

  if (event === "billing.cancelled" || event === "subscription.cancelled") {
    return BillingEventStatus.CANCELED;
  }

  return BillingEventStatus.PENDING;
}

function centsToDecimal(value: number | null | undefined) {
  if (typeof value !== "number") {
    return undefined;
  }

  return new Prisma.Decimal(value).div(100);
}

function parseDate(value: string | undefined) {
  if (!value) {
    return undefined;
  }

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

function resourceFromPayload(payload: AbacateWebhookPayload) {
  const checkout = payload.data?.checkout;
  const subscription = payload.data?.subscription;

  return {
    id: subscription?.id ?? checkout?.id ?? payload.data?.id,
    externalId: subscription?.externalId ?? checkout?.externalId ?? payload.data?.externalId,
    customerId:
      subscription?.customerId ??
      checkout?.customerId ??
      payload.data?.customerId ??
      payload.data?.customer?.id,
    status: subscription?.status ?? checkout?.status ?? payload.data?.status,
    amount: checkout?.amount ?? payload.data?.amount,
    paidAmount: checkout?.paidAmount ?? payload.data?.paidAmount,
    updatedAt: subscription?.currentPeriodEnd ?? checkout?.updatedAt ?? payload.data?.updatedAt,
    currentPeriodStart: parseDate(subscription?.currentPeriodStart),
    currentPeriodEnd: parseDate(subscription?.currentPeriodEnd)
  };
}

async function findSubscription(resource: ReturnType<typeof resourceFromPayload>) {
  const prisma = getPrisma();

  if (resource.id) {
    const subscription = await prisma.subscription.findFirst({
      where: {
        abacateSubscriptionId: resource.id
      },
      include: {
        tenant: true
      }
    });

    if (subscription) {
      return subscription;
    }
  }

  if (resource.externalId) {
    const subscription = await prisma.subscription.findFirst({
      where: {
        tenantId: resource.externalId
      },
      include: {
        tenant: true
      }
    });

    if (subscription) {
      return subscription;
    }
  }

  if (resource.customerId) {
    return prisma.subscription.findFirst({
      where: {
        abacateCustomerId: resource.customerId
      },
      include: {
        tenant: true
      }
    });
  }

  return null;
}

export async function POST(request: Request) {
  const url = new URL(request.url);
  const configuredSecret = process.env.ABACATEPAY_WEBHOOK_SECRET;
  const receivedSecret = url.searchParams.get("webhookSecret");

  if (!configuredSecret || receivedSecret !== configuredSecret) {
    return json(400, { error: "Assinatura inválida" });
  }

  const rawBody = await request.text();
  const signature = request.headers.get("x-webhook-signature");

  if (!verifyAbacateWebhookSignature(rawBody, signature)) {
    return json(400, { error: "Assinatura inválida" });
  }

  const payload = JSON.parse(rawBody) as AbacateWebhookPayload;
  const event = payload.event;

  if (!event) {
    return json(400, { error: "Evento inválido" });
  }

  const resource = resourceFromPayload(payload);
  const subscription = await findSubscription(resource);

  if (!subscription) {
    return json(200, { ok: true, ignored: true });
  }

  const eventId = payload.id ?? `${event}:${resource.id ?? resource.customerId ?? Date.now()}`;
  const prisma = getPrisma();
  const alreadyProcessed = await prisma.billingEvent.findUnique({
    where: {
      abacateEventId: eventId
    },
    select: {
      id: true
    }
  });

  if (alreadyProcessed) {
    return json(200, { ok: true, duplicate: true });
  }

  const now = new Date();
  const status = eventStatus(event);
  const nextPeriodEnd = resource.currentPeriodEnd ?? addMonths(now, 1);
  const amount = centsToDecimal(resource.paidAmount ?? resource.amount);

  await prisma.$transaction(async (tx) => {
    await tx.billingEvent.create({
      data: {
        tenantId: subscription.tenantId,
        subscriptionId: subscription.id,
        abacateEventId: eventId,
        abacateBillingId: resource.id,
        status,
        amount,
        paidAt: status === BillingEventStatus.PAID ? now : undefined,
        rawPayload: payload as Prisma.InputJsonValue
      }
    });

    if (status === BillingEventStatus.PAID) {
      await tx.subscription.update({
        where: {
          id: subscription.id
        },
        data: {
          status: SubscriptionStatus.ACTIVE,
          currentPeriodStart: resource.currentPeriodStart ?? now,
          currentPeriodEnd: nextPeriodEnd,
          abacateSubscriptionId: resource.id ?? subscription.abacateSubscriptionId,
          abacateCustomerId: resource.customerId ?? subscription.abacateCustomerId
        }
      });

      await tx.tenant.update({
        where: {
          id: subscription.tenantId
        },
        data: {
          active: true,
          suspended: false,
          suspendedAt: null,
          suspendedReason: null
        }
      });
    }

    if (event === "billing.pending") {
      await tx.subscription.update({
        where: {
          id: subscription.id
        },
        data: {
          status: SubscriptionStatus.UNPAID
        }
      });

      await tx.notification.create({
        data: {
          tenantId: subscription.tenantId,
          title: "Cobrança pendente",
          message: "Existe uma cobrança pendente na assinatura da casa.",
          type: "BILLING"
        }
      });
    }

    if (status === BillingEventStatus.FAILED) {
      await tx.subscription.update({
        where: {
          id: subscription.id
        },
        data: {
          status: SubscriptionStatus.PAST_DUE
        }
      });

      await tx.notification.create({
        data: {
          tenantId: subscription.tenantId,
          title: "Falha na cobrança",
          message: "Não foi possível confirmar a cobrança da assinatura.",
          type: "BILLING"
        }
      });
    }

    if (status === BillingEventStatus.CANCELED) {
      await tx.subscription.update({
        where: {
          id: subscription.id
        },
        data: {
          status: SubscriptionStatus.CANCELED,
          canceledAt: now
        }
      });

      await tx.tenant.update({
        where: {
          id: subscription.tenantId
        },
        data: {
          suspended: true,
          suspendedAt: now,
          suspendedReason: "Assinatura cancelada na AbacatePay."
        }
      });
    }
  });

  return json(200, { ok: true });
}
