import NextAuth, { type DefaultSession } from "next-auth";
import type { JWT as AuthJwt } from "next-auth/jwt";
import Credentials from "next-auth/providers/credentials";
import { compare } from "bcryptjs";
import { z } from "zod";

import { getEffectiveAccess } from "@/lib/auth/permissions";
import { getPrisma } from "@/lib/prisma";

type AuthUser = {
  id: string;
  name: string;
  email: string;
  tenantId: string | null;
  tenantSlug: string | null;
  isSuperAdmin: boolean;
  roles: string[];
  permissions: string[];
};

type VinculaJwt = AuthJwt & {
  id?: string;
  tenantId?: string | null;
  tenantSlug?: string | null;
  isSuperAdmin?: boolean;
  roles?: string[];
  permissions?: string[];
};

const credentialsSchema = z.object({
  email: z.string().email().transform((value) => value.toLowerCase().trim()),
  password: z.string().min(1),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .optional()
    .transform((value) => (value ? value : undefined)),
  scope: z.enum(["tenant", "admin"]).optional()
});

async function authorizePlatformAdmin(
  email: string,
  password: string
): Promise<AuthUser | null> {
  const prisma = getPrisma();
  const admin = await prisma.platformAdmin.findUnique({
    where: {
      email
    }
  });

  if (!admin?.active) {
    return null;
  }

  const validPassword = await compare(password, admin.passwordHash);

  if (!validPassword) {
    return null;
  }

  return {
    id: admin.id,
    name: admin.name,
    email: admin.email,
    tenantId: null,
    tenantSlug: null,
    isSuperAdmin: true,
    roles: ["super-admin"],
    permissions: ["platform:*"]
  };
}

async function authorizeTenantUser(
  email: string,
  password: string,
  slug: string
): Promise<AuthUser | null> {
  const prisma = getPrisma();

  const tenant = await prisma.tenant.findUnique({
    where: {
      slug
    },
    select: {
      id: true,
      slug: true,
      active: true,
      suspended: true
    }
  });

  if (!tenant?.active || tenant.suspended) {
    return null;
  }

  const user = await prisma.user.findUnique({
    where: {
      tenantId_email: {
        tenantId: tenant.id,
        email
      }
    }
  });

  if (!user?.active) {
    return null;
  }

  const validPassword = await compare(password, user.passwordHash);

  if (!validPassword) {
    return null;
  }

  const access = await getEffectiveAccess(user.id, tenant.id);

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    tenantId: tenant.id,
    tenantSlug: tenant.slug,
    isSuperAdmin: false,
    roles: access.roles,
    permissions: access.permissions
  };
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  session: {
    strategy: "jwt"
  },
  pages: {
    signIn: "/login"
  },
  providers: [
    Credentials({
      credentials: {
        email: { label: "E-mail", type: "email" },
        password: { label: "Senha", type: "password" },
        slug: { label: "Tenant", type: "text" },
        scope: { label: "Escopo", type: "text" }
      },
      async authorize(rawCredentials) {
        const parsed = credentialsSchema.safeParse(rawCredentials);

        if (!parsed.success) {
          return null;
        }

        const { email, password, scope, slug } = parsed.data;

        if (scope === "admin") {
          return authorizePlatformAdmin(email, password);
        }

        if (!slug) {
          return null;
        }

        return authorizeTenantUser(email, password, slug);
      }
    })
  ],
  callbacks: {
    async jwt({ token, user, trigger }) {
      const vinculaToken = token as VinculaJwt;

      if (user) {
        const authUser = user as AuthUser;
        vinculaToken.id = authUser.id;
        vinculaToken.name = authUser.name;
        vinculaToken.email = authUser.email;
        vinculaToken.tenantId = authUser.tenantId;
        vinculaToken.tenantSlug = authUser.tenantSlug;
        vinculaToken.isSuperAdmin = authUser.isSuperAdmin;
        vinculaToken.roles = authUser.roles;
        vinculaToken.permissions = authUser.permissions;
      }

      if (trigger === "update" && vinculaToken.id && vinculaToken.tenantId) {
        const access = await getEffectiveAccess(
          String(vinculaToken.id),
          String(vinculaToken.tenantId)
        );
        vinculaToken.roles = access.roles;
        vinculaToken.permissions = access.permissions;
      }

      return vinculaToken;
    },
    async session({ session, token }) {
      const vinculaToken = token as VinculaJwt;

      session.user.id = String(vinculaToken.id);
      session.user.tenantId =
        typeof vinculaToken.tenantId === "string" ? vinculaToken.tenantId : null;
      session.user.tenantSlug =
        typeof vinculaToken.tenantSlug === "string"
          ? vinculaToken.tenantSlug
          : null;
      session.user.isSuperAdmin = Boolean(vinculaToken.isSuperAdmin);
      session.user.roles = Array.isArray(vinculaToken.roles)
        ? vinculaToken.roles.map(String)
        : [];
      session.user.permissions = Array.isArray(vinculaToken.permissions)
        ? vinculaToken.permissions.map(String)
        : [];

      return session;
    }
  }
});

declare module "next-auth" {
  interface Session {
    user: DefaultSession["user"] & {
      id: string;
      tenantId: string | null;
      tenantSlug: string | null;
      isSuperAdmin: boolean;
      roles: string[];
      permissions: string[];
    };
  }

  interface User extends AuthUser {}
}
