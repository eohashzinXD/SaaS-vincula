import { notFound } from "next/navigation";

import {
  dashboardNavItems,
  permissionForDashboardSection
} from "@/components/dashboard/dashboard-nav";
import { requireTenantPermission } from "@/lib/auth/guards";
import { getPrisma } from "@/lib/prisma";
import {
  createAmaciAction,
  createCategoryAction,
  createCronogramaAction,
  createFunctionAction,
  createMonthlyPaymentAction,
  createNotificationAction,
  createPointAction,
  createStudyAction
} from "@/app/[slug]/dashboard/[section]/actions";

type SectionPageProps = {
  params: {
    slug: string;
    section: string;
  };
};

type Option = {
  id: string;
  name: string;
};

const sectionDescriptions: Record<string, string> = {
  estudos: "Materiais de estudo e arquivos da casa.",
  pontos: "Pontos cantados, letras e áudios.",
  funcoes: "Funções, cargos e responsabilidades.",
  cronogramas: "Giras, festas, estudos e compromissos.",
  amaci: "Amacis, deitadas e acompanhamento espiritual.",
  mensalidades: "Pagamentos, pendências e isenções.",
  notificacoes: "Comunicados internos da casa.",
  aniversariantes: "Aniversários dos membros.",
  diretoria: "Composição da diretoria.",
  categorias: "Categorias usadas nos módulos.",
  configuracoes: "Dados gerais e preferências da casa."
};

const inputClass =
  "h-10 rounded-md border border-border bg-white px-3 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15";
const textareaClass =
  "min-h-24 rounded-md border border-border bg-white px-3 py-2 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15";

function formatDate(date: Date | null | undefined) {
  return date ? date.toLocaleDateString("pt-BR") : "-";
}

function money(value: unknown) {
  return Number(value ?? 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL"
  });
}

function Header({ title, description }: { title: string; description: string }) {
  return (
    <section className="rounded-lg border border-border bg-white p-6 shadow-sm">
      <span className="text-sm font-semibold uppercase text-primary">Módulo</span>
      <h1 className="mt-3 text-3xl font-semibold tracking-normal">{title}</h1>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">
        {description}
      </p>
    </section>
  );
}

function Field({
  label,
  children
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="grid gap-2 text-sm font-medium">
      {label}
      {children}
    </label>
  );
}

function SubmitButton({ children }: { children: React.ReactNode }) {
  return (
    <button
      type="submit"
      className="inline-flex h-10 items-center justify-center rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90"
    >
      {children}
    </button>
  );
}

function EmptyState({ label }: { label: string }) {
  return (
    <div className="rounded-md bg-background p-4 text-sm text-muted-foreground">
      {label}
    </div>
  );
}

function CategorySelect({ categories }: { categories: Option[] }) {
  return (
    <select name="categoryId" className={inputClass}>
      <option value="">Sem categoria</option>
      {categories.map((category) => (
        <option key={category.id} value={category.id}>
          {category.name}
        </option>
      ))}
    </select>
  );
}

function UserSelect({ users }: { users: Option[] }) {
  return (
    <select name="userId" required className={inputClass}>
      <option value="">Selecione</option>
      {users.map((user) => (
        <option key={user.id} value={user.id}>
          {user.name}
        </option>
      ))}
    </select>
  );
}

export default async function DashboardSectionPage({ params }: SectionPageProps) {
  const navItem = dashboardNavItems.find(
    (item) => item.href === `dashboard/${params.section}`
  );

  if (!navItem) {
    notFound();
  }

  const permission = permissionForDashboardSection(params.section);

  if (!permission) {
    notFound();
  }

  const access = await requireTenantPermission(params.slug, permission);

  if (!access.ok) {
    return (
      <div className="mx-auto max-w-7xl">
        <section className="rounded-lg border border-border bg-white p-6 shadow-sm">
          <span className="text-sm font-semibold uppercase text-red-600">
            Acesso negado
          </span>
          <h1 className="mt-3 text-3xl font-semibold tracking-normal">
            Sem permissão
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">
            Sua conta não possui a permissão necessária para acessar este módulo.
          </p>
        </section>
      </div>
    );
  }

  const prisma = getPrisma();
  const tenantId = access.session.user.tenantId;
  const permissions = access.session.user.permissions;
  const canManage = (key: string) => permissions.includes(key);

  const [categories, users] = await Promise.all([
    prisma.category.findMany({
      where: { tenantId },
      orderBy: { name: "asc" },
      select: { id: true, name: true }
    }),
    prisma.user.findMany({
      where: { tenantId, active: true },
      orderBy: { name: "asc" },
      select: { id: true, name: true }
    })
  ]);

  let content: React.ReactNode;

  if (params.section === "categorias") {
    const items = await prisma.category.findMany({
      where: { tenantId },
      orderBy: { name: "asc" },
      include: {
        _count: {
          select: {
            studies: true,
            points: true
          }
        }
      }
    });

    content = (
      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <section className="rounded-lg border border-border bg-white p-6 shadow-sm">
          <h2 className="text-xl font-semibold">Categorias</h2>
          <div className="mt-5 grid gap-3">
            {items.length === 0 ? (
              <EmptyState label="Nenhuma categoria cadastrada." />
            ) : (
              items.map((category) => (
                <div
                  key={category.id}
                  className="grid gap-2 rounded-md border border-border p-4 text-sm md:grid-cols-[1fr_160px]"
                >
                  <div>
                    <div className="font-semibold">{category.name}</div>
                    <div className="mt-1 text-muted-foreground">{category.slug}</div>
                  </div>
                  <div className="text-muted-foreground">
                    {category._count.studies} estudos · {category._count.points} pontos
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        {canManage("categories:manage") ? (
          <form
            action={createCategoryAction.bind(null, params.slug)}
            className="rounded-lg border border-border bg-white p-6 shadow-sm"
          >
            <h2 className="text-xl font-semibold">Nova categoria</h2>
            <div className="mt-5 grid gap-4">
              <Field label="Nome">
                <input name="name" required minLength={2} className={inputClass} />
              </Field>
              <SubmitButton>Criar categoria</SubmitButton>
            </div>
          </form>
        ) : null}
      </div>
    );
  } else if (params.section === "estudos") {
    const items = await prisma.studyMaterial.findMany({
      where: { tenantId },
      orderBy: { createdAt: "desc" },
      include: {
        category: { select: { name: true } },
        author: { select: { name: true } }
      }
    });

    content = (
      <div className="grid gap-6 lg:grid-cols-[1fr_420px]">
        <section className="rounded-lg border border-border bg-white p-6 shadow-sm">
          <h2 className="text-xl font-semibold">Estudos</h2>
          <div className="mt-5 grid gap-3">
            {items.length === 0 ? (
              <EmptyState label="Nenhum estudo cadastrado." />
            ) : (
              items.map((item) => (
                <div key={item.id} className="rounded-md border border-border p-4 text-sm">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="font-semibold">{item.title}</div>
                      <div className="mt-1 text-muted-foreground">
                        {item.category?.name ?? "Sem categoria"} · {item.author.name}
                      </div>
                    </div>
                    <span className="rounded-md bg-background px-2 py-1 text-xs font-semibold">
                      {item.type}
                    </span>
                  </div>
                  {item.description ? (
                    <p className="mt-3 leading-6 text-muted-foreground">
                      {item.description}
                    </p>
                  ) : null}
                </div>
              ))
            )}
          </div>
        </section>

        {canManage("study:create") ? (
          <form
            action={createStudyAction.bind(null, params.slug)}
            className="rounded-lg border border-border bg-white p-6 shadow-sm"
          >
            <h2 className="text-xl font-semibold">Novo estudo</h2>
            <div className="mt-5 grid gap-4">
              <Field label="Título">
                <input name="title" required minLength={2} className={inputClass} />
              </Field>
              <Field label="Categoria">
                <CategorySelect categories={categories} />
              </Field>
              <Field label="Descrição">
                <textarea name="description" className={textareaClass} />
              </Field>
              <Field label="Conteúdo">
                <textarea name="content" className={textareaClass} />
              </Field>
              <SubmitButton>Criar estudo</SubmitButton>
            </div>
          </form>
        ) : null}
      </div>
    );
  } else if (params.section === "pontos") {
    const items = await prisma.point.findMany({
      where: { tenantId },
      orderBy: { createdAt: "desc" },
      include: {
        category: { select: { name: true } }
      }
    });

    content = (
      <div className="grid gap-6 lg:grid-cols-[1fr_420px]">
        <section className="rounded-lg border border-border bg-white p-6 shadow-sm">
          <h2 className="text-xl font-semibold">Pontos cantados</h2>
          <div className="mt-5 grid gap-3">
            {items.length === 0 ? (
              <EmptyState label="Nenhum ponto cadastrado." />
            ) : (
              items.map((item) => (
                <div key={item.id} className="rounded-md border border-border p-4 text-sm">
                  <div className="font-semibold">{item.title}</div>
                  <div className="mt-1 text-muted-foreground">
                    {item.category?.name ?? "Sem categoria"}
                  </div>
                  <p className="mt-3 whitespace-pre-wrap leading-6 text-muted-foreground">
                    {item.lyrics}
                  </p>
                </div>
              ))
            )}
          </div>
        </section>

        {canManage("points:create") ? (
          <form
            action={createPointAction.bind(null, params.slug)}
            className="rounded-lg border border-border bg-white p-6 shadow-sm"
          >
            <h2 className="text-xl font-semibold">Novo ponto</h2>
            <div className="mt-5 grid gap-4">
              <Field label="Título">
                <input name="title" required minLength={2} className={inputClass} />
              </Field>
              <Field label="Categoria">
                <CategorySelect categories={categories} />
              </Field>
              <Field label="Letra">
                <textarea name="lyrics" required className={textareaClass} />
              </Field>
              <SubmitButton>Criar ponto</SubmitButton>
            </div>
          </form>
        ) : null}
      </div>
    );
  } else if (params.section === "funcoes") {
    const items = await prisma.functionAssignment.findMany({
      where: { tenantId },
      orderBy: { title: "asc" },
      include: {
        user: { select: { name: true } }
      }
    });

    content = (
      <div className="grid gap-6 lg:grid-cols-[1fr_420px]">
        <section className="rounded-lg border border-border bg-white p-6 shadow-sm">
          <h2 className="text-xl font-semibold">Funções</h2>
          <div className="mt-5 grid gap-3">
            {items.length === 0 ? (
              <EmptyState label="Nenhuma função cadastrada." />
            ) : (
              items.map((item) => (
                <div key={item.id} className="rounded-md border border-border p-4 text-sm">
                  <div className="font-semibold">{item.title}</div>
                  <div className="mt-1 text-muted-foreground">
                    {item.user?.name ?? "Sem responsável"}
                  </div>
                  {item.description ? (
                    <p className="mt-3 leading-6 text-muted-foreground">
                      {item.description}
                    </p>
                  ) : null}
                </div>
              ))
            )}
          </div>
        </section>

        {canManage("functions:manage") ? (
          <form
            action={createFunctionAction.bind(null, params.slug)}
            className="rounded-lg border border-border bg-white p-6 shadow-sm"
          >
            <h2 className="text-xl font-semibold">Nova função</h2>
            <div className="mt-5 grid gap-4">
              <Field label="Título">
                <input name="title" required minLength={2} className={inputClass} />
              </Field>
              <Field label="Responsável">
                <select name="userId" className={inputClass}>
                  <option value="">Sem responsável</option>
                  {users.map((user) => (
                    <option key={user.id} value={user.id}>
                      {user.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Descrição">
                <textarea name="description" className={textareaClass} />
              </Field>
              <SubmitButton>Criar função</SubmitButton>
            </div>
          </form>
        ) : null}
      </div>
    );
  } else if (params.section === "cronogramas") {
    const items = await prisma.cronograma.findMany({
      where: { tenantId },
      orderBy: { startsAt: "asc" }
    });

    content = (
      <div className="grid gap-6 lg:grid-cols-[1fr_420px]">
        <section className="rounded-lg border border-border bg-white p-6 shadow-sm">
          <h2 className="text-xl font-semibold">Cronogramas</h2>
          <div className="mt-5 grid gap-3">
            {items.length === 0 ? (
              <EmptyState label="Nenhum cronograma cadastrado." />
            ) : (
              items.map((item) => (
                <div
                  key={item.id}
                  className="grid gap-3 rounded-md border border-border p-4 text-sm md:grid-cols-[120px_1fr_100px]"
                >
                  <div className="font-semibold">{formatDate(item.startsAt)}</div>
                  <div>
                    <div className="font-semibold">{item.title}</div>
                    <div className="mt-1 text-muted-foreground">
                      {item.location ?? "Local não informado"}
                    </div>
                  </div>
                  <div className="text-muted-foreground">{item.type}</div>
                </div>
              ))
            )}
          </div>
        </section>

        {canManage("cronogramas:manage") ? (
          <form
            action={createCronogramaAction.bind(null, params.slug)}
            className="rounded-lg border border-border bg-white p-6 shadow-sm"
          >
            <h2 className="text-xl font-semibold">Novo cronograma</h2>
            <div className="mt-5 grid gap-4">
              <Field label="Título">
                <input name="title" required minLength={2} className={inputClass} />
              </Field>
              <Field label="Tipo">
                <select name="type" required className={inputClass}>
                  <option value="GIRA">Gira</option>
                  <option value="FESTA">Festa</option>
                  <option value="AMACI">Amaci</option>
                  <option value="ESTUDO">Estudo</option>
                  <option value="OUTRO">Outro</option>
                </select>
              </Field>
              <Field label="Data e hora">
                <input name="startsAt" type="datetime-local" required className={inputClass} />
              </Field>
              <Field label="Local">
                <input name="location" className={inputClass} />
              </Field>
              <Field label="Descrição">
                <textarea name="description" className={textareaClass} />
              </Field>
              <SubmitButton>Criar cronograma</SubmitButton>
            </div>
          </form>
        ) : null}
      </div>
    );
  } else if (params.section === "amaci") {
    const items = await prisma.amaciBath.findMany({
      where: { tenantId },
      orderBy: { takenAt: "desc" },
      include: {
        user: { select: { name: true } }
      }
    });

    content = (
      <div className="grid gap-6 lg:grid-cols-[1fr_420px]">
        <section className="rounded-lg border border-border bg-white p-6 shadow-sm">
          <h2 className="text-xl font-semibold">Amaci</h2>
          <div className="mt-5 grid gap-3">
            {items.length === 0 ? (
              <EmptyState label="Nenhum amaci registrado." />
            ) : (
              items.map((item) => (
                <div key={item.id} className="rounded-md border border-border p-4 text-sm">
                  <div className="font-semibold">{item.user.name}</div>
                  <div className="mt-1 text-muted-foreground">
                    {item.orixa} · {formatDate(item.takenAt)}
                  </div>
                  {item.notes ? (
                    <p className="mt-3 leading-6 text-muted-foreground">{item.notes}</p>
                  ) : null}
                </div>
              ))
            )}
          </div>
        </section>

        {canManage("amaci:manage") ? (
          <form
            action={createAmaciAction.bind(null, params.slug)}
            className="rounded-lg border border-border bg-white p-6 shadow-sm"
          >
            <h2 className="text-xl font-semibold">Registrar amaci</h2>
            <div className="mt-5 grid gap-4">
              <Field label="Membro">
                <UserSelect users={users} />
              </Field>
              <Field label="Orixá">
                <input name="orixa" required minLength={2} className={inputClass} />
              </Field>
              <Field label="Data">
                <input name="takenAt" type="date" required className={inputClass} />
              </Field>
              <Field label="Observações">
                <textarea name="notes" className={textareaClass} />
              </Field>
              <SubmitButton>Registrar</SubmitButton>
            </div>
          </form>
        ) : null}
      </div>
    );
  } else if (params.section === "mensalidades") {
    const now = new Date();
    const items = await prisma.monthlyPayment.findMany({
      where: { tenantId },
      orderBy: [{ year: "desc" }, { month: "desc" }],
      include: {
        user: { select: { name: true } }
      },
      take: 60
    });

    content = (
      <div className="grid gap-6 lg:grid-cols-[1fr_420px]">
        <section className="rounded-lg border border-border bg-white p-6 shadow-sm">
          <h2 className="text-xl font-semibold">Mensalidades</h2>
          <div className="mt-5 grid gap-3">
            {items.length === 0 ? (
              <EmptyState label="Nenhuma mensalidade registrada." />
            ) : (
              items.map((item) => (
                <div
                  key={item.id}
                  className="grid gap-3 rounded-md border border-border p-4 text-sm md:grid-cols-[1fr_120px_120px]"
                >
                  <div>
                    <div className="font-semibold">{item.user.name}</div>
                    <div className="mt-1 text-muted-foreground">
                      {String(item.month).padStart(2, "0")}/{item.year}
                    </div>
                  </div>
                  <div>{money(item.amount)}</div>
                  <div className="font-semibold">{item.status}</div>
                </div>
              ))
            )}
          </div>
        </section>

        {canManage("monthly:manage") ? (
          <form
            action={createMonthlyPaymentAction.bind(null, params.slug)}
            className="rounded-lg border border-border bg-white p-6 shadow-sm"
          >
            <h2 className="text-xl font-semibold">Lançar mensalidade</h2>
            <div className="mt-5 grid gap-4">
              <Field label="Membro">
                <UserSelect users={users} />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Mês">
                  <input
                    name="month"
                    type="number"
                    min={1}
                    max={12}
                    defaultValue={now.getMonth() + 1}
                    required
                    className={inputClass}
                  />
                </Field>
                <Field label="Ano">
                  <input
                    name="year"
                    type="number"
                    min={2020}
                    defaultValue={now.getFullYear()}
                    required
                    className={inputClass}
                  />
                </Field>
              </div>
              <Field label="Valor">
                <input
                  name="amount"
                  type="number"
                  min={0}
                  step="0.01"
                  required
                  className={inputClass}
                />
              </Field>
              <Field label="Status">
                <select name="status" required className={inputClass}>
                  <option value="UNPAID">Em aberto</option>
                  <option value="PAID">Pago</option>
                  <option value="EXEMPT">Isento</option>
                </select>
              </Field>
              <SubmitButton>Salvar mensalidade</SubmitButton>
            </div>
          </form>
        ) : null}
      </div>
    );
  } else if (params.section === "notificacoes") {
    const items = await prisma.notification.findMany({
      where: { tenantId },
      orderBy: { createdAt: "desc" },
      include: {
        _count: {
          select: {
            recipients: true
          }
        }
      },
      take: 50
    });

    content = (
      <div className="grid gap-6 lg:grid-cols-[1fr_420px]">
        <section className="rounded-lg border border-border bg-white p-6 shadow-sm">
          <h2 className="text-xl font-semibold">Comunicados</h2>
          <div className="mt-5 grid gap-3">
            {items.length === 0 ? (
              <EmptyState label="Nenhum comunicado enviado." />
            ) : (
              items.map((item) => (
                <div key={item.id} className="rounded-md border border-border p-4 text-sm">
                  <div className="flex items-start justify-between gap-4">
                    <div className="font-semibold">{item.title}</div>
                    <span className="rounded-md bg-background px-2 py-1 text-xs font-semibold">
                      {item.type}
                    </span>
                  </div>
                  <p className="mt-3 leading-6 text-muted-foreground">{item.message}</p>
                  <div className="mt-3 text-xs text-muted-foreground">
                    {item._count.recipients} destinatários · {formatDate(item.createdAt)}
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        {canManage("notifications:manage") ? (
          <form
            action={createNotificationAction.bind(null, params.slug)}
            className="rounded-lg border border-border bg-white p-6 shadow-sm"
          >
            <h2 className="text-xl font-semibold">Novo comunicado</h2>
            <div className="mt-5 grid gap-4">
              <Field label="Título">
                <input name="title" required minLength={2} className={inputClass} />
              </Field>
              <Field label="Tipo">
                <select name="type" required className={inputClass}>
                  <option value="INFO">Informativo</option>
                  <option value="BILLING">Cobrança</option>
                  <option value="INVITE">Convite</option>
                  <option value="SYSTEM">Sistema</option>
                </select>
              </Field>
              <Field label="Mensagem">
                <textarea name="message" required className={textareaClass} />
              </Field>
              <SubmitButton>Enviar comunicado</SubmitButton>
            </div>
          </form>
        ) : null}
      </div>
    );
  } else if (params.section === "aniversariantes") {
    const items = await prisma.user.findMany({
      where: {
        tenantId,
        active: true,
        birthDate: {
          not: null
        }
      },
      orderBy: [{ birthDate: "asc" }, { name: "asc" }],
      select: {
        id: true,
        name: true,
        birthDate: true
      }
    });

    content = (
      <section className="rounded-lg border border-border bg-white p-6 shadow-sm">
        <h2 className="text-xl font-semibold">Aniversariantes</h2>
        <div className="mt-5 grid gap-3">
          {items.length === 0 ? (
            <EmptyState label="Nenhum aniversário cadastrado." />
          ) : (
            items.map((user) => (
              <div
                key={user.id}
                className="grid grid-cols-[1fr_120px] rounded-md border border-border p-4 text-sm"
              >
                <span className="font-semibold">{user.name}</span>
                <span className="text-muted-foreground">{formatDate(user.birthDate)}</span>
              </div>
            ))
          )}
        </div>
      </section>
    );
  } else if (params.section === "diretoria") {
    const items = await prisma.user.findMany({
      where: {
        tenantId,
        active: true,
        roles: {
          some: {
            tenantId,
            role: {
              slug: {
                in: ["tenant-admin", "diretoria"]
              }
            }
          }
        }
      },
      orderBy: { name: "asc" },
      include: {
        roles: {
          include: {
            role: {
              select: {
                name: true
              }
            }
          }
        }
      }
    });

    content = (
      <section className="rounded-lg border border-border bg-white p-6 shadow-sm">
        <h2 className="text-xl font-semibold">Diretoria</h2>
        <div className="mt-5 grid gap-3">
          {items.length === 0 ? (
            <EmptyState label="Nenhum membro da diretoria encontrado." />
          ) : (
            items.map((user) => (
              <div key={user.id} className="rounded-md border border-border p-4 text-sm">
                <div className="font-semibold">{user.name}</div>
                <div className="mt-1 text-muted-foreground">{user.email}</div>
                <div className="mt-3 text-xs font-semibold uppercase text-primary">
                  {user.roles.map((item) => item.role.name).join(", ")}
                </div>
              </div>
            ))
          )}
        </div>
      </section>
    );
  } else if (params.section === "configuracoes") {
    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
      include: {
        subscription: {
          include: {
            plan: true
          }
        }
      }
    });

    content = (
      <section className="grid gap-4 md:grid-cols-2">
        <div className="rounded-lg border border-border bg-white p-6 shadow-sm">
          <h2 className="text-xl font-semibold">Dados da casa</h2>
          <div className="mt-5 grid gap-3 text-sm">
            <div className="rounded-md bg-background p-3">
              Nome: <span className="font-semibold">{tenant?.name}</span>
            </div>
            <div className="rounded-md bg-background p-3">
              Slug: <span className="font-semibold">{params.slug}</span>
            </div>
            <div className="rounded-md bg-background p-3">
              Status: <span className="font-semibold">{tenant?.suspended ? "Suspenso" : "Ativo"}</span>
            </div>
          </div>
        </div>
        <div className="rounded-lg border border-border bg-white p-6 shadow-sm">
          <h2 className="text-xl font-semibold">Assinatura</h2>
          <div className="mt-5 grid gap-3 text-sm">
            <div className="rounded-md bg-background p-3">
              Plano: <span className="font-semibold">{tenant?.subscription?.plan.name ?? "Sem plano"}</span>
            </div>
            <div className="rounded-md bg-background p-3">
              Status: <span className="font-semibold">{tenant?.subscription?.status ?? "Sem assinatura"}</span>
            </div>
            <div className="rounded-md bg-background p-3">
              Próxima cobrança:{" "}
              <span className="font-semibold">
                {formatDate(tenant?.subscription?.currentPeriodEnd)}
              </span>
            </div>
          </div>
        </div>
      </section>
    );
  } else {
    notFound();
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <Header
        title={navItem.label}
        description={sectionDescriptions[params.section] ?? "Módulo interno."}
      />
      {content}
    </div>
  );
}
