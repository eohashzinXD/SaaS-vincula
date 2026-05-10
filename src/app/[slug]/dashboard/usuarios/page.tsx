import { InviteForm } from "@/app/[slug]/dashboard/usuarios/invite-form";
import { requireTenantPermission } from "@/lib/auth/guards";
import { getPrisma } from "@/lib/prisma";

type UsersPageProps = {
  params: {
    slug: string;
  };
};

function inviteStatus(invite: {
  acceptedAt: Date | null;
  expiresAt: Date;
}) {
  if (invite.acceptedAt) {
    return "Aceito";
  }

  if (invite.expiresAt < new Date()) {
    return "Expirado";
  }

  return "Pendente";
}

export default async function UsersPage({ params }: UsersPageProps) {
  const access = await requireTenantPermission(params.slug, "users:read");

  if (!access.ok) {
    return (
      <div className="rounded-lg border border-border bg-white p-8 shadow-sm">
        <span className="text-sm font-semibold uppercase text-primary">Acesso negado</span>
        <h1 className="mt-3 text-2xl font-semibold">Sem permissão para usuários</h1>
        <p className="mt-3 text-sm text-muted-foreground">
          Seu papel não permite visualizar os usuários deste tenant.
        </p>
      </div>
    );
  }

  const prisma = getPrisma();
  const tenantId = access.session.user.tenantId;
  const canCreate = access.session.user.permissions.includes("users:create");

  const [users, roles, invites] = await Promise.all([
    prisma.user.findMany({
      where: {
        tenantId
      },
      orderBy: {
        name: "asc"
      },
      select: {
        id: true,
        name: true,
        email: true,
        active: true,
        createdAt: true,
        roles: {
          select: {
            role: {
              select: {
                name: true
              }
            }
          }
        }
      }
    }),
    prisma.role.findMany({
      where: {
        tenantId
      },
      orderBy: {
        name: "asc"
      },
      select: {
        id: true,
        name: true,
        description: true
      }
    }),
    prisma.tenantInvite.findMany({
      where: {
        tenantId
      },
      orderBy: {
        createdAt: "desc"
      },
      take: 10,
      select: {
        id: true,
        email: true,
        token: true,
        expiresAt: true,
        acceptedAt: true,
        role: {
          select: {
            name: true
          }
        }
      }
    })
  ]);

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="rounded-lg border border-border bg-white p-6 shadow-sm">
        <span className="text-sm font-semibold uppercase text-primary">Usuários</span>
        <h1 className="mt-3 text-3xl font-semibold tracking-normal">
          Membros e convites
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">
          Gerencie o acesso do tenant com convites por token. Cada consulta usa
          exclusivamente o `tenantId` da sessão autenticada.
        </p>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_420px]">
        <section className="rounded-lg border border-border bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-xl font-semibold">Membros</h2>
            <span className="rounded-md bg-background px-3 py-1 text-sm font-medium">
              {users.length} cadastrados
            </span>
          </div>

          <div className="mt-6 overflow-hidden rounded-lg border border-border">
            <div className="grid grid-cols-[1fr_180px_120px] bg-background px-4 py-3 text-xs font-semibold uppercase text-muted-foreground">
              <span>Nome</span>
              <span>Papéis</span>
              <span>Status</span>
            </div>
            {users.map((user) => (
              <div
                key={user.id}
                className="grid grid-cols-[1fr_180px_120px] items-center border-t border-border px-4 py-4 text-sm"
              >
                <div>
                  <div className="font-semibold">{user.name}</div>
                  <div className="mt-1 text-muted-foreground">{user.email}</div>
                </div>
                <div className="text-muted-foreground">
                  {user.roles.map((item) => item.role.name).join(", ") || "Sem papel"}
                </div>
                <div>
                  <span className="rounded-md bg-background px-2 py-1 text-xs font-semibold">
                    {user.active ? "Ativo" : "Inativo"}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>

        {canCreate ? (
          <InviteForm slug={params.slug} roles={roles} />
        ) : (
          <div className="rounded-lg border border-border bg-white p-6 text-sm text-muted-foreground shadow-sm">
            Seu papel permite visualizar usuários, mas não criar convites.
          </div>
        )}
      </div>

      <section className="rounded-lg border border-border bg-white p-6 shadow-sm">
        <h2 className="text-xl font-semibold">Últimos convites</h2>
        <div className="mt-6 grid gap-3">
          {invites.length === 0 ? (
            <div className="rounded-md bg-background p-4 text-sm text-muted-foreground">
              Nenhum convite gerado ainda.
            </div>
          ) : (
            invites.map((invite) => (
              <div
                key={invite.id}
                className="grid gap-3 rounded-md border border-border p-4 text-sm md:grid-cols-[1fr_160px_120px]"
              >
                <div>
                  <div className="font-semibold">{invite.email}</div>
                  <code className="mt-2 block break-all rounded bg-background px-3 py-2 text-xs text-muted-foreground">
                    /{params.slug}/aceitar-convite?token={invite.token}
                  </code>
                </div>
                <div className="text-muted-foreground">{invite.role.name}</div>
                <div className="font-semibold">{inviteStatus(invite)}</div>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
