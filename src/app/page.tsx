import Link from "next/link";

import {
  Bell,
  BookOpen,
  CalendarDays,
  CreditCard,
  LockKeyhole,
  Music2,
  UsersRound
} from "lucide-react";

import { DashboardScene } from "@/components/marketing/dashboard-scene";
import { PlanCard } from "@/components/marketing/plan-card";
import { plans } from "@/components/marketing/plan-data";
import { SiteHeader } from "@/components/marketing/site-header";

const features = [
  {
    title: "Membros e permissões",
    description: "Papéis, convites e acessos por casa, com dados isolados por tenant.",
    icon: UsersRound
  },
  {
    title: "Estudos e pontos",
    description: "Organize materiais, categorias e pontos cantados em um só painel.",
    icon: BookOpen
  },
  {
    title: "Cronogramas",
    description: "Acompanhe giras, festas, estudos, amacis e compromissos da casa.",
    icon: CalendarDays
  },
  {
    title: "Mensalidades",
    description: "Controle pagamentos, isenções e pendências dos membros.",
    icon: CreditCard
  },
  {
    title: "Comunicados",
    description: "Mantenha a casa informada com avisos internos e notificações.",
    icon: Bell
  },
  {
    title: "Pontos cantados",
    description: "Centralize letras, áudios e referências para consulta segura.",
    icon: Music2
  }
];

export default function HomePage() {
  return (
    <main className="min-h-screen">
      <SiteHeader />

      <section className="relative flex min-h-[92vh] items-center overflow-hidden px-4 pb-16 pt-28 sm:px-6">
        <DashboardScene />
        <div className="relative z-10 mx-auto w-full max-w-6xl">
          <div className="max-w-2xl">
            <div className="mb-5 inline-flex items-center gap-2 rounded-md border border-primary/20 bg-white/78 px-3 py-2 text-sm font-medium text-primary backdrop-blur">
              <LockKeyhole className="h-4 w-4" aria-hidden="true" />
              Cada terreiro com dados próprios e acesso independente
            </div>
            <h1 className="text-5xl font-semibold leading-[1.02] tracking-normal text-foreground sm:text-6xl lg:text-7xl">
              Víncula
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-8 text-muted-foreground">
              Plataforma de gestão para casas de Umbanda e Candomblé organizarem membros,
              estudos, pontos, cronogramas, amaci, mensalidades e comunicados em um
              ambiente protegido.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/cadastro"
                className="inline-flex h-12 items-center justify-center rounded-md bg-primary px-6 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90"
              >
                Criar conta
              </Link>
              <Link
                href="/precos"
                className="inline-flex h-12 items-center justify-center rounded-md border border-border bg-white/82 px-6 text-sm font-semibold transition hover:bg-white"
              >
                Ver planos
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section id="modulos" className="border-y border-border bg-white px-4 py-20 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <div className="mb-10 max-w-2xl">
            <span className="text-sm font-semibold uppercase text-primary">Módulos</span>
            <h2 className="mt-3 text-3xl font-semibold tracking-normal sm:text-4xl">
              Gestão completa para a rotina da casa
            </h2>
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {features.map((feature) => (
              <article key={feature.title} className="rounded-lg border border-border bg-background p-6">
                <feature.icon className="mb-5 h-6 w-6 text-primary" aria-hidden="true" />
                <h3 className="text-lg font-semibold">{feature.title}</h3>
                <p className="mt-3 text-sm leading-6 text-muted-foreground">
                  {feature.description}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="gestao" className="px-4 py-20 sm:px-6">
        <div className="mx-auto grid max-w-6xl gap-8 lg:grid-cols-[0.9fr_1.1fr]">
          <div>
            <span className="text-sm font-semibold uppercase text-primary">Isolamento</span>
            <h2 className="mt-3 text-3xl font-semibold tracking-normal sm:text-4xl">
              Um painel para cada casa, sem mistura de dados
            </h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {[
              "Slug próprio na URL",
              "Sessão vinculada ao tenant",
              "Consultas filtradas por tenantId",
              "Admin global separado do painel da casa"
            ].map((item) => (
              <div key={item} className="rounded-lg border border-border bg-white p-5 text-sm font-medium">
                {item}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-foreground px-4 py-20 text-white sm:px-6">
        <div className="mx-auto max-w-6xl">
          <div className="mb-10 flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <span className="text-sm font-semibold uppercase text-[#7dd6bd]">Planos</span>
              <h2 className="mt-3 text-3xl font-semibold tracking-normal sm:text-4xl">
                Comece com 14 dias no Profissional
              </h2>
            </div>
            <Link
              href="/precos"
              className="inline-flex h-11 items-center justify-center rounded-md border border-white/20 px-5 text-sm font-semibold transition hover:bg-white/10"
            >
              Comparar planos
            </Link>
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            {plans.map((plan) => (
              <PlanCard key={plan.name} plan={plan} />
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
