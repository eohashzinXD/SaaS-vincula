import { Suspense } from "react";

import { SiteHeader } from "@/components/marketing/site-header";

import { CadastroForm } from "./cadastro-form";

export default function CadastroPage() {
  return (
    <main className="min-h-screen bg-background">
      <SiteHeader />

      <section className="px-4 pb-20 pt-28 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <div className="mb-10 max-w-3xl">
            <span className="text-sm font-semibold uppercase text-primary">Cadastro</span>
            <h1 className="mt-4 text-4xl font-semibold tracking-normal sm:text-5xl">
              Crie o espaço da sua casa
            </h1>
            <p className="mt-5 text-lg leading-8 text-muted-foreground">
              Configure o tenant, escolha o plano e crie o primeiro administrador da
              casa. O trial do plano Profissional dura 14 dias.
            </p>
          </div>

          <Suspense fallback={<div className="rounded-lg border border-border bg-white p-6" />}>
            <CadastroForm />
          </Suspense>
        </div>
      </section>
    </main>
  );
}
