import Link from "next/link";

import { Check, HardDrive, UsersRound } from "lucide-react";

import { plans } from "@/components/marketing/plan-data";

type Plan = (typeof plans)[number];

export function PlanCard({ plan }: { plan: Plan }) {
  const featured = "featured" in plan && plan.featured;

  return (
    <article
      className={`rounded-lg border bg-white p-6 shadow-sm ${
        featured ? "border-primary ring-2 ring-primary/15" : "border-border"
      }`}
    >
      <div className="mb-6">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-xl font-semibold">{plan.name}</h3>
          {featured ? (
            <span className="rounded-md bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
              Trial 14 dias
            </span>
          ) : null}
        </div>
        <p className="mt-3 min-h-12 text-sm leading-6 text-muted-foreground">
          {plan.description}
        </p>
      </div>

      <div className="mb-6 flex items-end gap-1">
        <span className="text-sm font-medium text-muted-foreground">R$</span>
        <span className="font-mono text-4xl font-semibold">{plan.price}</span>
        <span className="pb-1 text-sm font-medium text-muted-foreground">/mês</span>
      </div>

      <div className="mb-6 grid grid-cols-2 gap-3 text-sm">
        <div className="rounded-md border border-border bg-background p-3">
          <UsersRound className="mb-2 h-4 w-4 text-primary" aria-hidden="true" />
          {plan.users}
        </div>
        <div className="rounded-md border border-border bg-background p-3">
          <HardDrive className="mb-2 h-4 w-4 text-primary" aria-hidden="true" />
          {plan.storage}
        </div>
      </div>

      <ul className="mb-7 space-y-3 text-sm text-muted-foreground">
        {plan.features.map((feature) => (
          <li key={feature} className="flex gap-2">
            <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            <span>{feature}</span>
          </li>
        ))}
      </ul>

      <Link
        href={`/cadastro?plano=${plan.name.toLowerCase()}`}
        className={`inline-flex h-11 w-full items-center justify-center rounded-md text-sm font-semibold transition ${
          featured
            ? "bg-primary text-primary-foreground hover:bg-primary/90"
            : "border border-border bg-white hover:bg-muted"
        }`}
      >
        Escolher plano
      </Link>
    </article>
  );
}
