"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { requireTenantActionPermission } from "@/lib/auth/guards";
import { getPrisma } from "@/lib/prisma";
import { resolveTenantContext } from "@/lib/tenant-context";
import { normalizeSlug } from "@/lib/slug";

async function requireSectionAction(slug: string, permission: string) {
  const tenant = await resolveTenantContext(slug);
  const access = await requireTenantActionPermission(tenant.tenantId, permission);

  if (!access.ok) {
    throw new Error(access.error);
  }

  return {
    tenantId: tenant.tenantId,
    session: access.session
  };
}

function optionalString(value: FormDataEntryValue | null) {
  const stringValue = typeof value === "string" ? value.trim() : "";
  return stringValue.length > 0 ? stringValue : undefined;
}

function optionalDate(value: FormDataEntryValue | null) {
  const stringValue = optionalString(value);
  return stringValue ? new Date(stringValue) : undefined;
}

function sectionPath(slug: string, section: string) {
  return `/${slug}/dashboard/${section}`;
}

async function assertTenantCategory(tenantId: string, categoryId?: string) {
  if (!categoryId) {
    return;
  }

  const category = await getPrisma().category.findFirst({
    where: {
      id: categoryId,
      tenantId
    },
    select: {
      id: true
    }
  });

  if (!category) {
    throw new Error("Categoria inválida para este tenant.");
  }
}

async function assertTenantUser(tenantId: string, userId?: string) {
  if (!userId) {
    return;
  }

  const user = await getPrisma().user.findFirst({
    where: {
      id: userId,
      tenantId
    },
    select: {
      id: true
    }
  });

  if (!user) {
    throw new Error("Usuário inválido para este tenant.");
  }
}

export async function createCategoryAction(slug: string, formData: FormData) {
  const { tenantId } = await requireSectionAction(slug, "categories:manage");
  const schema = z.object({
    name: z.string().min(2)
  });
  const data = schema.parse({
    name: formData.get("name")
  });

  await getPrisma().category.create({
    data: {
      tenantId,
      name: data.name,
      slug: normalizeSlug(data.name)
    }
  });

  revalidatePath(sectionPath(slug, "categorias"));
}

export async function createStudyAction(slug: string, formData: FormData) {
  const { tenantId, session } = await requireSectionAction(slug, "study:create");
  const schema = z.object({
    title: z.string().min(2),
    description: z.string().optional(),
    content: z.string().optional(),
    categoryId: z.string().optional()
  });
  const data = schema.parse({
    title: formData.get("title"),
    description: optionalString(formData.get("description")),
    content: optionalString(formData.get("content")),
    categoryId: optionalString(formData.get("categoryId"))
  });

  await assertTenantCategory(tenantId, data.categoryId);

  await getPrisma().studyMaterial.create({
    data: {
      tenantId,
      authorId: session.user.id,
      title: data.title,
      description: data.description,
      content: data.content,
      categoryId: data.categoryId,
      type: "TEXT"
    }
  });

  revalidatePath(sectionPath(slug, "estudos"));
}

export async function createPointAction(slug: string, formData: FormData) {
  const { tenantId } = await requireSectionAction(slug, "points:create");
  const schema = z.object({
    title: z.string().min(2),
    lyrics: z.string().min(2),
    categoryId: z.string().optional()
  });
  const data = schema.parse({
    title: formData.get("title"),
    lyrics: formData.get("lyrics"),
    categoryId: optionalString(formData.get("categoryId"))
  });

  await assertTenantCategory(tenantId, data.categoryId);

  await getPrisma().point.create({
    data: {
      tenantId,
      title: data.title,
      lyrics: data.lyrics,
      categoryId: data.categoryId
    }
  });

  revalidatePath(sectionPath(slug, "pontos"));
}

export async function createFunctionAction(slug: string, formData: FormData) {
  const { tenantId } = await requireSectionAction(slug, "functions:manage");
  const schema = z.object({
    title: z.string().min(2),
    description: z.string().optional(),
    userId: z.string().optional()
  });
  const data = schema.parse({
    title: formData.get("title"),
    description: optionalString(formData.get("description")),
    userId: optionalString(formData.get("userId"))
  });

  await assertTenantUser(tenantId, data.userId);

  await getPrisma().functionAssignment.create({
    data: {
      tenantId,
      title: data.title,
      description: data.description,
      userId: data.userId
    }
  });

  revalidatePath(sectionPath(slug, "funcoes"));
}

export async function createCronogramaAction(slug: string, formData: FormData) {
  const { tenantId } = await requireSectionAction(slug, "cronogramas:manage");
  const startsAt = optionalDate(formData.get("startsAt"));
  const schema = z.object({
    title: z.string().min(2),
    description: z.string().optional(),
    type: z.enum(["GIRA", "FESTA", "AMACI", "ESTUDO", "OUTRO"]),
    startsAt: z.date(),
    location: z.string().optional()
  });
  const data = schema.parse({
    title: formData.get("title"),
    description: optionalString(formData.get("description")),
    type: formData.get("type"),
    startsAt,
    location: optionalString(formData.get("location"))
  });

  await getPrisma().cronograma.create({
    data: {
      tenantId,
      title: data.title,
      description: data.description,
      type: data.type,
      startsAt: data.startsAt,
      month: data.startsAt.getMonth() + 1,
      year: data.startsAt.getFullYear(),
      location: data.location
    }
  });

  revalidatePath(sectionPath(slug, "cronogramas"));
}

export async function createAmaciAction(slug: string, formData: FormData) {
  const { tenantId } = await requireSectionAction(slug, "amaci:manage");
  const takenAt = optionalDate(formData.get("takenAt"));
  const schema = z.object({
    userId: z.string().min(1),
    orixa: z.string().min(2),
    takenAt: z.date(),
    notes: z.string().optional()
  });
  const data = schema.parse({
    userId: formData.get("userId"),
    orixa: formData.get("orixa"),
    takenAt,
    notes: optionalString(formData.get("notes"))
  });

  await assertTenantUser(tenantId, data.userId);

  await getPrisma().amaciBath.create({
    data: {
      tenantId,
      userId: data.userId,
      orixa: data.orixa,
      takenAt: data.takenAt,
      notes: data.notes
    }
  });

  revalidatePath(sectionPath(slug, "amaci"));
}

export async function createMonthlyPaymentAction(slug: string, formData: FormData) {
  const { tenantId } = await requireSectionAction(slug, "monthly:manage");
  const schema = z.object({
    userId: z.string().min(1),
    month: z.coerce.number().int().min(1).max(12),
    year: z.coerce.number().int().min(2020),
    amount: z.coerce.number().min(0),
    status: z.enum(["PAID", "UNPAID", "EXEMPT"])
  });
  const data = schema.parse({
    userId: formData.get("userId"),
    month: formData.get("month"),
    year: formData.get("year"),
    amount: formData.get("amount"),
    status: formData.get("status")
  });

  await assertTenantUser(tenantId, data.userId);

  await getPrisma().monthlyPayment.upsert({
    where: {
      tenantId_userId_month_year: {
        tenantId,
        userId: data.userId,
        month: data.month,
        year: data.year
      }
    },
    update: {
      amount: data.amount,
      status: data.status,
      paidAt: data.status === "PAID" ? new Date() : null
    },
    create: {
      tenantId,
      userId: data.userId,
      month: data.month,
      year: data.year,
      amount: data.amount,
      status: data.status,
      paidAt: data.status === "PAID" ? new Date() : null
    }
  });

  revalidatePath(sectionPath(slug, "mensalidades"));
}

export async function createNotificationAction(slug: string, formData: FormData) {
  const { tenantId } = await requireSectionAction(slug, "notifications:manage");
  const schema = z.object({
    title: z.string().min(2),
    message: z.string().min(2),
    type: z.enum(["INFO", "BILLING", "INVITE", "SYSTEM"])
  });
  const data = schema.parse({
    title: formData.get("title"),
    message: formData.get("message"),
    type: formData.get("type")
  });
  const prisma = getPrisma();

  const users = await prisma.user.findMany({
    where: {
      tenantId,
      active: true
    },
    select: {
      id: true
    }
  });

  await prisma.notification.create({
    data: {
      tenantId,
      title: data.title,
      message: data.message,
      type: data.type,
      recipients: {
        create: users.map((user) => ({
          tenantId,
          userId: user.id
        }))
      }
    }
  });

  revalidatePath(sectionPath(slug, "notificacoes"));
}
