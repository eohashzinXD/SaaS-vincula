"use server";

import { randomUUID } from "node:crypto";

import { Prisma } from "@prisma/client";
import { z } from "zod";

import { requireTenantActionPermission } from "@/lib/auth/guards";
import { getPrisma } from "@/lib/prisma";
import { resolveTenantContext } from "@/lib/tenant-context";

export type CreateInviteState = {
  ok: boolean;
  error?: string;
  inviteLink?: string;
  fieldErrors?: Record<string, string>;
};

const createInviteSchema = z.object({
  email: z.string().email("Informe um e-mail válido.").toLowerCase(),
  roleId: z.string().min(1, "Selecione um papel.")
});

export async function createTenantInviteAction(
  slug: string,
  _state: CreateInviteState,
  formData: FormData
): Promise<CreateInviteState> {
  const tenant = await resolveTenantContext(slug);
  const access = await requireTenantActionPermission(tenant.tenantId, "users:create");

  if (!access.ok) {
    return {
      ok: false,
      error: access.error
    };
  }

  const parsed = createInviteSchema.safeParse({
    email: formData.get("email"),
    roleId: formData.get("roleId")
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: "Revise os campos do convite.",
      fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string>
    };
  }

  const prisma = getPrisma();

  try {
    const role = await prisma.role.findFirst({
      where: {
        id: parsed.data.roleId,
        tenantId: tenant.tenantId
      },
      select: {
        id: true
      }
    });

    if (!role) {
      return {
        ok: false,
        fieldErrors: {
          roleId: "Papel inválido para este tenant."
        }
      };
    }

    const existingUser = await prisma.user.findUnique({
      where: {
        tenantId_email: {
          tenantId: tenant.tenantId,
          email: parsed.data.email
        }
      },
      select: {
        id: true
      }
    });

    if (existingUser) {
      return {
        ok: false,
        fieldErrors: {
          email: "Este e-mail já pertence a um usuário deste tenant."
        }
      };
    }

    const invite = await prisma.tenantInvite.create({
      data: {
        tenantId: tenant.tenantId,
        email: parsed.data.email,
        token: randomUUID(),
        roleId: role.id,
        createdById: access.session.user.id,
        expiresAt: new Date(Date.now() + 72 * 60 * 60 * 1000)
      }
    });

    return {
      ok: true,
      inviteLink: `/${slug}/aceitar-convite?token=${invite.token}`
    };
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2021") {
      return {
        ok: false,
        error: "Banco ainda não preparado. Rode as migrations antes de criar convites."
      };
    }

    return {
      ok: false,
      error: "Não foi possível criar o convite agora."
    };
  }
}
