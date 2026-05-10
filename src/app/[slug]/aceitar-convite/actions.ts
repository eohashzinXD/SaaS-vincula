"use server";

import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { Prisma } from "@prisma/client";
import { z } from "zod";

import { getPrisma } from "@/lib/prisma";
import { resolveTenantContext } from "@/lib/tenant-context";

export type AcceptInviteState = {
  ok: boolean;
  error?: string;
  fieldErrors?: Record<string, string>;
};

const acceptInviteSchema = z.object({
  name: z.string().min(3, "Informe seu nome completo."),
  password: z.string().min(8, "Use pelo menos 8 caracteres.")
});

function firstFieldErrors(error: z.ZodError) {
  const flattened = error.flatten().fieldErrors;

  return Object.fromEntries(
    Object.entries(flattened).flatMap(([key, messages]) =>
      messages?.[0] ? [[key, messages[0]]] : []
    )
  );
}

export async function acceptTenantInviteAction(
  slug: string,
  token: string,
  _state: AcceptInviteState,
  formData: FormData
): Promise<AcceptInviteState> {
  const parsed = acceptInviteSchema.safeParse({
    name: formData.get("name"),
    password: formData.get("password")
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: "Revise os campos para aceitar o convite.",
      fieldErrors: firstFieldErrors(parsed.error)
    };
  }

  const tenant = await resolveTenantContext(slug);
  const prisma = getPrisma();

  try {
    const invite = await prisma.tenantInvite.findFirst({
      where: {
        tenantId: tenant.tenantId,
        token
      },
      select: {
        id: true,
        email: true,
        roleId: true,
        acceptedAt: true,
        expiresAt: true
      }
    });

    if (!invite) {
      return {
        ok: false,
        error: "Convite inválido para este tenant."
      };
    }

    if (invite.acceptedAt) {
      return {
        ok: false,
        error: "Este convite já foi aceito."
      };
    }

    if (invite.expiresAt < new Date()) {
      return {
        ok: false,
        error: "Este convite expirou. Solicite um novo convite ao admin da casa."
      };
    }

    const existingUser = await prisma.user.findUnique({
      where: {
        tenantId_email: {
          tenantId: tenant.tenantId,
          email: invite.email
        }
      },
      select: {
        id: true
      }
    });

    if (existingUser) {
      return {
        ok: false,
        error: "Este e-mail já possui acesso ao tenant."
      };
    }

    const passwordHash = await bcrypt.hash(parsed.data.password, 12);

    await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          tenantId: tenant.tenantId,
          name: parsed.data.name,
          email: invite.email,
          passwordHash,
          roles: {
            create: {
              tenantId: tenant.tenantId,
              roleId: invite.roleId
            }
          }
        },
        select: {
          id: true
        }
      });

      await tx.tenantInvite.update({
        where: {
          id: invite.id
        },
        data: {
          acceptedAt: new Date(),
          acceptedById: user.id
        }
      });
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2021") {
      return {
        ok: false,
        error: "Banco ainda não preparado. Rode as migrations antes de aceitar convites."
      };
    }

    return {
      ok: false,
      error: "Não foi possível aceitar o convite agora."
    };
  }

  redirect(`/${slug}/login?convite=aceito`);
}
