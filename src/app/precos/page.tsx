import Link from "next/link";

import { Check, Minus } from "lucide-react";

import { PlanCard } from "@/components/marketing/plan-card";
import { plans } from "@/components/marketing/plan-data";
import { SiteHeader } from "@/components/marketing/site-header";

const comparison = [
  ["Usuários", "30", "100", "Ilimitado"],
  ["Armazenamento", "500 MB", "2 GB", "10 GB"],
  ["Estudos e categorias", true, true, true],
  ["Pontos cantados", true, true, true],
  ["Cronogramas", true, true, true],
  ["Amaci e deitadas", true, true, true],
  ["Mensalidades", true, true, true],
  ["Comunicados", true, true, true],
  ["Notificações avançadas", false, false, true]
] as const;

function ValueCell({ value }: { value: string | boolean }) {
  if (typeof value === "boolean") {
    return value ? (
      <Check className="mx-auto h-5 w-5 text-primary" aria-label="Incluído" />
    ) : (
      <Minus className="mx-auto h-5 w-5 text-muted-foreground" aria-label="Não incluído" />
    );
  }

  return <span>{value}</span>;
}

export default function PricingPage() {
  return (
    <main className="min-h-screen bg-background">
      <SiteHeader />

      <section className="px-4 pb-14 pt-28 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <div className="max-w-3xl">
            <span className="text-sm font-semibold uppercase text-primary">Preços</span>
            <h1 className="mt-4 text-4xl font-semibold tracking-normal sm:text-5xl">
              Planos para diferentes tamanhos de casa
            </h1>
            <p className="mt-5 text-lg leading-8 text-muted-foreground">
              Todos os planos mantêm isolamento por tenant, autenticação contextual e
              controle de permissões. O plano Profissional começa com 14 dias grátis.
            </p>
          </div>
        </div>
      </section>

      <section className="px-4 pb-16 sm:px-6">
        <div className="mx-auto grid max-w-6xl gap-4 lg:grid-cols-3">
          {plans.map((plan) => (
            <PlanCard key={plan.name} plan={plan} />
          ))}
        </div>
      </section>

      <section className="px-4 pb-20 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <div className="overflow-hidden rounded-lg border border-border bg-white">
            <div className="grid grid-cols-4 border-b border-border bg-muted/60 px-4 py-4 text-sm font-semibold">
              <div>Recurso</div>
              {plans.map((plan) => (
                <div key={plan.name} className="text-center">
                  {plan.name}
                </div>
              ))}
            </div>

            {comparison.map(([feature, basic, pro, premium]) => (
              <div
                key={feature}
                className="grid grid-cols-4 border-b border-border px-4 py-4 text-sm last:border-b-0"
              >
                <div className="font-medium">{feature}</div>
                <div className="text-center text-muted-foreground">
                  <ValueCell value={basic} />
                </div>
                <div className="text-center text-muted-foreground">
                  <ValueCell value={pro} />
                </div>
                <div className="text-center text-muted-foreground">
                  <ValueCell value={premium} />
                </div>
              </div>
            ))}
          </div>

          <div className="mt-8 rounded-lg border border-border bg-white p-6 md:flex md:items-center md:justify-between">
            <div>
              <h2 className="text-xl font-semibold">Pronto para configurar sua casa?</h2>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                Crie o tenant, escolha o plano e comece a organizar a operação em poucos passos.
              </p>
            </div>
            <Link
              href="/cadastro"
              className="mt-5 inline-flex h-11 items-center justify-center rounded-md bg-primary px-5 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90 md:mt-0"
            >
              Criar conta
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
