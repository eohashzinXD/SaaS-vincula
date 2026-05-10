import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";

import { getPrisma } from "@/lib/prisma";
import { isValidSlug, normalizeSlug } from "@/lib/slug";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const slug = normalizeSlug(url.searchParams.get("slug") ?? "");

  if (!isValidSlug(slug)) {
    return NextResponse.json({
      available: false,
      slug,
      reason: "Use ao menos 3 caracteres com letras, números e hífens."
    });
  }

  try {
    const existingTenant = await getPrisma().tenant.findUnique({
      where: {
        slug
      },
      select: {
        id: true
      }
    });

    return NextResponse.json({
      available: !existingTenant,
      slug
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2021") {
      return NextResponse.json(
        {
          available: false,
          slug,
          reason: "Banco ainda não preparado. Aplique as migrações antes do cadastro."
        },
        { status: 503 }
      );
    }

    throw error;
  }
}
