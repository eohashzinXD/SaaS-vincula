import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";

import { getPrisma } from "@/lib/prisma";

type Params = {
  params: {
    slug: string;
  };
};

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request, { params }: Params) {
  if (request.headers.get("x-vincula-internal") !== "tenant-resolver") {
    return NextResponse.json({ error: "Acesso negado" }, { status: 403 });
  }

  const slug = params.slug.trim().toLowerCase();

  if (!slug) {
    return NextResponse.json({ error: "Tenant invalido" }, { status: 400 });
  }

  let tenant;

  try {
    tenant = await getPrisma().tenant.findUnique({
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
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2021") {
      return NextResponse.json(
        { error: "Banco ainda não preparado" },
        { status: 503 }
      );
    }

    throw error;
  }

  if (!tenant) {
    return NextResponse.json({ error: "Tenant nao encontrado" }, { status: 404 });
  }

  if (!tenant.active || tenant.suspended) {
    return NextResponse.json(
      {
        error: "Tenant suspenso",
        tenant: {
          id: tenant.id,
          slug: tenant.slug,
          name: tenant.name,
          active: tenant.active,
          suspended: tenant.suspended
        }
      },
      { status: 403 }
    );
  }

  return NextResponse.json({
    tenant: {
      id: tenant.id,
      slug: tenant.slug,
      name: tenant.name,
      active: tenant.active,
      suspended: tenant.suspended
    }
  });
}
