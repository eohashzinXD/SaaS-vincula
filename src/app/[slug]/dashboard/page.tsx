import Link from "next/link";

import {
  Bell,
  BookOpen,
  CalendarDays,
  CreditCard,
  Music2,
  UsersRound
} from "lucide-react";

import { requireTenantPermission } from "@/lib/auth/guards";
import { getPrisma } from "@/lib/prisma";

type DashboardPageProps = {
  params: {
    slug: string;
  };
};

const moduleCards = [
  {
    label: "Usuários",
    href: "usuarios",
    permission: "users:read",
    icon: UsersRound,
    description: "Membros ativos no tenant."
  },
  {
    label: "Estudos",
    href: "estudos",
    permission: "study:read",
    icon: BookOpen,
    description: "Materiais cadastrados para a casa."
  },
  {
    label: "Pontos",
    href: "pontos",
    permission: "points:read",
    icon: Music2,
    description: "Pontos cantados disponíveis."
  },
  {
    label: "Cronogramas",
    href: "cronogramas",
    permission: "cronogramas:read",
    icon: CalendarDays,
    description: "Eventos e compromissos futuros."
  },
  {
    label: "Mensalidades",
    href: "mensalidades",
    permission: "monthly:read",
    icon: CreditCard,
    description: "Pagamentos em aberto."
  },
  {
    label: "Notificações",
    href: "notificacoes",
    permission: "notifications:read",
    icon: Bell,
    description: "Comunicados não lidos."
  }
] as const;

function subscriptionLabel(status: string | undefined) {
  const labels: Record<string, string> = {
    TRIALING: "Trial",
    ACTIVE: "Ativa",
    PAST_DUE: "Em atraso",
    CANCELED: "Cancelada",
    UNPAID: "Pendente"
  };

  return status ? labels[status] ?? status : "Sem assinatura";
}

export default async function TenantDashboardPage({ params }: DashboardPageProps) {
  const access = await requireTenantPermission(params.slug, "dashboard:read");

  if (!access.ok) {
    return (
      <div className="mx-auto max-w-3xl rounded-lg border border-border bg-white p-8 shadow-sm">
        <span className="text-sm font-semibold uppercase text-primary">
          Acesso negado
        </span>
        <h1 className="mt-3 text-2xl font-semibold tracking-normal">
          Sem permissão para acessar o dashboard
        </h1>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">
          Sua sessão pertence a este tenant, mas seu papel não inclui a permissão
          necessária para visualizar esta área.
        </p>
      </div>
    );
  }

  const { session } = access;
  const tenantId = session.user.tenantId;
  const prisma = getPrisma();

  const [
    usersCount,
    studiesCount,
    pointsCount,
    cronogramasCount,
    pendingPaymentsCount,
    unreadNotificationsCount,
    subscription
  ] = await Promise.all([
    prisma.user.count({
      where: {
        tenantId,
        active: true
      }
    }),
    prisma.studyMaterial.count({
      where: {
        tenantId
      }
    }),
    prisma.point.count({
      where: {
        tenantId
      }
    }),
    prisma.cronograma.count({
      where: {
        tenantId,
        startsAt: {
          gte: new Date()
        }
      }
    }),
    prisma.monthlyPayment.count({
      where: {
        tenantId,
        status: "UNPAID"
      }
    }),
    prisma.notification.count({
      where: {
        tenantId
      }
    }),
    prisma.subscription.findUnique({
      where: {
        tenantId
      },
      include: {
        plan: true
      }
    })
  ]);

  const metrics = [
    usersCount,
    studiesCount,
    pointsCount,
    cronogramasCount,
    pendingPaymentsCount,
    unreadNotificationsCount
  ];
  const visibleCards = moduleCards
    .map((card, index) => ({
      ...card,
      metric: metrics[index]
    }))
    .filter((card) => session.user.permissions.includes(card.permission));

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <section className="grid gap-4 lg:grid-cols-[1fr_360px]">
        <div className="rounded-lg border border-border bg-white p-6 shadow-sm">
          <span className="text-sm font-semibold uppercase text-primary">Dashboard</span>
          <h1 className="mt-3 text-3xl font-semibold tracking-normal">
            Visão geral da casa
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">
            Acompanhamento inicial dos módulos do tenant. Todas as consultas desta tela
            usam o `tenantId` resolvido da sessão e do middleware.
          </p>
        </div>

        <div className="rounded-lg border border-border bg-white p-6 shadow-sm">
          <div className="text-sm font-semibold">Assinatura</div>
          <div className="mt-4 flex items-end justify-between gap-4">
            <div>
              <div className="text-2xl font-semibold">
                {subscription?.plan.name ?? "Sem plano"}
              </div>
              <div className="mt-1 text-sm text-muted-foreground">
                {subscriptionLabel(subscription?.status)}
              </div>
            </div>
            <Link
              href={`/${params.slug}/dashboard/configuracoes/assinatura`}
              className="inline-flex h-10 items-center rounded-md border border-border px-3 text-sm font-semibold transition hover:bg-muted"
            >
              Gerenciar
            </Link>
          </div>
          {subscription?.currentPeriodEnd ? (
            <div className="mt-4 rounded-md bg-background p-3 text-sm text-muted-foreground">
              Próxima cobrança:{" "}
              <span className="font-medium text-foreground">
                {subscription.currentPeriodEnd.toLocaleDateString("pt-BR")}
              </span>
            </div>
          ) : null}
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {visibleCards.map((card) => (
          <Link
            key={card.href}
            href={`/${params.slug}/dashboard/${card.href}`}
            className="rounded-lg border border-border bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-panel"
          >
            <div className="mb-5 flex items-center justify-between">
              <span className="flex h-10 w-10 items-center justify-center rounded-md bg-primary/10 text-primary">
                <card.icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="font-mono text-3xl font-semibold">{card.metric}</span>
            </div>
            <h2 className="text-lg font-semibold">{card.label}</h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              {card.description}
            </p>
          </Link>
        ))}
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-lg border border-border bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold">Próximos passos</h2>
          <div className="mt-5 space-y-3">
            {[
              "Revisar configurações da casa",
              "Convidar membros da diretoria",
              "Cadastrar categorias iniciais",
              "Adicionar o primeiro cronograma"
            ].map((item, index) => (
              <div key={item} className="flex items-center gap-3">
                <span className="flex h-7 w-7 items-center justify-center rounded-md bg-primary/10 font-mono text-xs text-primary">
                  {index + 1}
                </span>
                <span className="text-sm font-medium">{item}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-lg border border-border bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold">Segurança do tenant</h2>
          <div className="mt-5 grid gap-3 text-sm">
            <div className="rounded-md bg-background p-3">
              Sessão precisa pertencer ao tenant da URL.
            </div>
            <div className="rounded-md bg-background p-3">
              Super admin não acessa este painel como membro.
            </div>
            <div className="rounded-md bg-background p-3">
              Server Components recebem `x-tenant-id` do middleware.
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
