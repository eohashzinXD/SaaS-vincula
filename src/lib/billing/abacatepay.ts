import crypto from "node:crypto";

type AbacateResponse<T> = {
  data: T;
  error: string | null;
  success: boolean;
};

type AbacateCustomer = {
  id: string;
  email: string;
  name?: string | null;
};

type AbacateSubscriptionCheckout = {
  id: string;
  externalId?: string | null;
  url: string;
  customerId?: string | null;
  status?: string | null;
  amount?: number | null;
  createdAt?: string;
  updatedAt?: string;
};

export type CreateAbacateSubscriptionCheckoutInput = {
  customer: {
    email: string;
    name: string;
  };
  tenant: {
    id: string;
    slug: string;
  };
  plan: {
    productId: string;
  };
  returnUrl: string;
  completionUrl: string;
};

function apiUrl() {
  return (process.env.ABACATEPAY_API_URL ?? "https://api.abacatepay.com/v2").replace(
    /\/$/,
    ""
  );
}

function apiKey() {
  const key = process.env.ABACATEPAY_API_KEY;

  if (!key) {
    throw new Error("ABACATEPAY_API_KEY não configurada.");
  }

  return key;
}

async function abacateFetch<T>(path: string, init: RequestInit = {}) {
  const response = await fetch(`${apiUrl()}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${apiKey()}`,
      "Content-Type": "application/json",
      ...init.headers
    }
  });

  const payload = (await response.json()) as AbacateResponse<T>;

  if (!response.ok || !payload.success) {
    throw new Error(payload.error ?? `Erro AbacatePay (${response.status})`);
  }

  return payload.data;
}

export async function createAbacateCustomer(input: {
  email: string;
  name: string;
}) {
  return abacateFetch<AbacateCustomer>("/customers/create", {
    method: "POST",
    body: JSON.stringify({
      email: input.email,
      name: input.name,
      metadata: {
        source: "vincula-signup"
      }
    })
  });
}

export async function createAbacateSubscriptionCheckout(
  input: CreateAbacateSubscriptionCheckoutInput
) {
  const customer = await createAbacateCustomer(input.customer);

  const checkout = await abacateFetch<AbacateSubscriptionCheckout>(
    "/subscriptions/create",
    {
      method: "POST",
      body: JSON.stringify({
        items: [
          {
            id: input.plan.productId,
            quantity: 1
          }
        ],
        customerId: customer.id,
        externalId: input.tenant.id,
        returnUrl: input.returnUrl,
        completionUrl: input.completionUrl,
        methods: ["PIX", "CARD"],
        metadata: {
          tenantId: input.tenant.id,
          tenantSlug: input.tenant.slug
        }
      })
    }
  );

  return {
    customer,
    checkout
  };
}

export function verifyAbacateWebhookSignature(
  rawBody: string,
  signatureFromHeader: string | null
) {
  const publicKey = process.env.NEXT_PUBLIC_ABACATEPAY_PUBLIC_KEY;

  if (!publicKey || !signatureFromHeader) {
    return false;
  }

  const expectedSignature = crypto
    .createHmac("sha256", publicKey)
    .update(Buffer.from(rawBody, "utf8"))
    .digest("base64");

  const expected = Buffer.from(expectedSignature);
  const received = Buffer.from(signatureFromHeader);

  return expected.length === received.length && crypto.timingSafeEqual(expected, received);
}
