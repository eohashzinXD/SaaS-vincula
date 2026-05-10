import { headers } from "next/headers";

import { getPrisma } from "@/lib/prisma";

export type TenantContext = {
  tenantId: string;
  tenantSlug: string;
  tenantName: string;
};

export function getTenantContext(): TenantContext {
  const headerStore = headers();
  const tenantId = headerStore.get("x-tenant-id");
  const tenantSlug = headerStore.get("x-tenant-slug");
  const tenantName = headerStore.get("x-tenant-name");

  if (!tenantId || !tenantSlug || !tenantName) {
    throw new Error("Tenant nao resolvido para esta requisicao.");
  }

  return {
    tenantId,
    tenantSlug,
    tenantName
  };
}

export async function resolveTenantContext(slug: string): Promise<TenantContext> {
  const headerStore = headers();
  const tenantId = headerStore.get("x-tenant-id");
  const tenantSlug = headerStore.get("x-tenant-slug");
  const tenantName = headerStore.get("x-tenant-name");

  if (tenantId && tenantSlug && tenantName) {
    return {
      tenantId,
      tenantSlug,
      tenantName
    };
  }

  const tenant = await getPrisma().tenant.findUnique({
    where: {
      slug
    },
    select: {
      id: true,
      slug: true,
      name: true,
      active: true,
      suspended: true
    }
  });

  if (!tenant?.active || tenant.suspended) {
    throw new Error("Tenant nao resolvido para esta requisicao.");
  }

  return {
    tenantId: tenant.id,
    tenantSlug: tenant.slug,
    tenantName: tenant.name
  };
}
