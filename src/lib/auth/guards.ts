import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { hasPermission } from "@/lib/auth/permissions";

export type TenantSessionUser = {
  id: string;
  name?: string | null;
  email?: string | null;
  tenantId: string;
  tenantSlug: string;
  roles: string[];
  permissions: string[];
};

export type TenantSession = {
  user: TenantSessionUser;
};

export function hasPermissionInSession(
  session: TenantSession,
  permissionKey: string
) {
  return session.user.permissions.includes(permissionKey);
}

export async function requireTenantSession(slug: string): Promise<TenantSession> {
  const session = await auth();

  if (
    !session?.user ||
    session.user.isSuperAdmin ||
    !session.user.tenantId ||
    session.user.tenantSlug !== slug
  ) {
    redirect(`/${slug}/login`);
  }

  return {
    user: {
      id: session.user.id,
      name: session.user.name,
      email: session.user.email,
      tenantId: session.user.tenantId,
      tenantSlug: session.user.tenantSlug,
      roles: session.user.roles,
      permissions: session.user.permissions
    }
  };
}

export async function requireTenantPermission(
  slug: string,
  permissionKey: string
) {
  const session = await requireTenantSession(slug);

  if (!hasPermissionInSession(session, permissionKey)) {
    return {
      ok: false as const,
      error: "Sem permissão"
    };
  }

  return {
    ok: true as const,
    session
  };
}

export async function requireTenantActionPermission(
  resolvedTenantId: string,
  permissionKey: string
) {
  const session = await auth();

  if (!session?.user) {
    return {
      ok: false as const,
      error: "Não autenticado"
    };
  }

  if (
    session.user.isSuperAdmin ||
    !session.user.tenantId ||
    session.user.tenantId !== resolvedTenantId
  ) {
    return {
      ok: false as const,
      error: "Acesso negado"
    };
  }

  const ok = await hasPermission(session.user.id, session.user.tenantId, permissionKey);

  if (!ok) {
    return {
      ok: false as const,
      error: "Sem permissão"
    };
  }

  return {
    ok: true as const,
    session: {
      user: {
        id: session.user.id,
        tenantId: session.user.tenantId,
        tenantSlug: session.user.tenantSlug,
        roles: session.user.roles,
        permissions: session.user.permissions
      }
    }
  };
}
