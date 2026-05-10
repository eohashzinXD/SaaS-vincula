import Link from "next/link";
import { Prisma } from "@prisma/client";

import { AcceptInviteForm } from "@/app/[slug]/aceitar-convite/accept-invite-form";
import { getPrisma } from "@/lib/prisma";
import { resolveTenantContext } from "@/lib/tenant-context";

type AcceptInvitePageProps = {
  params: {
    slug: string;
  };
  searchParams: {
    token?: string;
  };
};

function InvalidInvite({ slug, message }: { slug: string; message: string }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-6 py-10">
      <div className="w-full max-w-md rounded-lg border border-border bg-white p-8 shadow-sm">
        <span className="text-sm font-semibold uppercase text-primary">Convite</span>
        <h1 className="mt-3 text-2xl font-semibold">Convite indisponível</h1>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">{message}</p>
        <Link
          href={`/${slug}/login`}
          className="mt-6 inline-flex h-10 items-center rounded-md border border-border px-4 text-sm font-semibold transition hover:bg-muted"
        >
          Voltar para login
        </Link>
      </div>
    </main>
  );
}

export default async function AcceptInvitePage({
  params,
  searchParams
}: AcceptInvitePageProps) {
  const token = searchParams.token;

  if (!token) {
    return (
      <InvalidInvite
        slug={params.slug}
        message="O link acessado não possui um token de convite."
      />
    );
  }

  let tenant;

  try {
    tenant = await resolveTenantContext(params.slug);
  } catch {
    return (
      <InvalidInvite
        slug={params.slug}
        message="Não foi possível validar o tenant deste convite."
      />
    );
  }

  try {
    const invite = await getPrisma().tenantInvite.findFirst({
      where: {
        tenantId: tenant.tenantId,
        token
      },
      select: {
        email: true,
        expiresAt: true,
        acceptedAt: true,
        role: {
          select: {
            name: true
          }
        }
      }
    });

    if (!invite) {
      return (
        <InvalidInvite
          slug={params.slug}
          message="Este convite não existe ou não pertence a este tenant."
        />
      );
    }

    if (invite.acceptedAt) {
      return (
        <InvalidInvite
          slug={params.slug}
          message="Este convite já foi aceito."
        />
      );
    }

    if (invite.expiresAt < new Date()) {
      return (
        <InvalidInvite
          slug={params.slug}
          message="Este convite expirou. Solicite um novo convite ao admin da casa."
        />
      );
    }

    return (
      <main className="flex min-h-screen items-center justify-center bg-background px-6 py-10">
        <div className="w-full max-w-md rounded-lg border border-border bg-white p-8 shadow-sm">
          <span className="text-sm font-semibold uppercase text-primary">
            {tenant.tenantName}
          </span>
          <h1 className="mt-3 text-2xl font-semibold">Aceitar convite</h1>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            Crie sua senha para acessar a casa como {invite.role.name}. O acesso
            ficará vinculado ao e-mail abaixo.
          </p>
          <div className="mt-5 rounded-md bg-background p-3 text-sm font-medium">
            {invite.email}
          </div>
          <AcceptInviteForm slug={params.slug} token={token} />
        </div>
      </main>
    );
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2021") {
      return (
        <InvalidInvite
          slug={params.slug}
          message="Banco ainda não preparado. Rode as migrations antes de aceitar convites."
        />
      );
    }

    return (
      <InvalidInvite
        slug={params.slug}
        message="Não foi possível carregar este convite agora."
      />
    );
  }
}
