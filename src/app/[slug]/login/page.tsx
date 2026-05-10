import Link from "next/link";

import { Building2, LockKeyhole } from "lucide-react";

import { resolveTenantContext } from "@/lib/tenant-context";

import { LoginForm } from "./login-form";

type LoginPageProps = {
  params: {
    slug: string;
  };
  searchParams: {
    callbackUrl?: string;
    created?: string;
  };
};

export default async function TenantLoginPage({ params, searchParams }: LoginPageProps) {
  let tenant;

  try {
    tenant = await resolveTenantContext(params.slug);
  } catch {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background px-4">
        <div className="max-w-md rounded-lg border border-border bg-white p-6 text-center shadow-sm">
          <h1 className="text-2xl font-semibold">Tenant indisponível</h1>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            Não foi possível carregar este tenant. Se o projeto ainda não foi
            preparado, aplique as migrações e rode o seed antes de acessar o login.
          </p>
          <Link
            href="/"
            className="mt-6 inline-flex h-10 items-center justify-center rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground"
          >
            Voltar
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="grid min-h-screen bg-background lg:grid-cols-[0.92fr_1.08fr]">
      <section className="flex min-h-[42vh] flex-col justify-between bg-foreground p-8 text-white lg:min-h-screen lg:p-10">
        <Link href="/" className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-white text-foreground">
            <Building2 className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="text-lg font-semibold">Víncula</span>
        </Link>

        <div className="max-w-xl">
          <div className="mb-5 inline-flex items-center gap-2 rounded-md border border-white/15 px-3 py-2 text-sm text-white/80">
            <LockKeyhole className="h-4 w-4" aria-hidden="true" />
            Acesso contextual da casa
          </div>
          <h1 className="text-4xl font-semibold tracking-normal sm:text-5xl">
            {tenant.tenantName}
          </h1>
          <p className="mt-5 text-base leading-7 text-white/70">
            Entre com uma conta vinculada a este tenant. Usuários de outras casas e
            operadores globais não acessam este painel.
          </p>
        </div>

        <div className="text-sm text-white/55">/{params.slug}</div>
      </section>

      <section className="flex items-center px-4 py-10 sm:px-6 lg:px-16">
        <div className="mx-auto w-full max-w-md rounded-lg border border-border bg-white p-6 shadow-sm">
          <div className="mb-8">
            <h2 className="text-2xl font-semibold">Entrar no painel</h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              Use o e-mail e senha cadastrados para esta casa.
            </p>
          </div>

          <LoginForm
            slug={params.slug}
            callbackUrl={searchParams.callbackUrl ?? null}
            created={searchParams.created === "1"}
          />
        </div>
      </section>
    </main>
  );
}
