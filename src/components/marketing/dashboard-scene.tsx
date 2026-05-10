import {
  Bell,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  CreditCard,
  Music2,
  ShieldCheck,
  UsersRound
} from "lucide-react";

const modules = [
  { label: "Membros", value: "128", icon: UsersRound },
  { label: "Estudos", value: "42", icon: BookOpen },
  { label: "Pontos", value: "86", icon: Music2 },
  { label: "Cronogramas", value: "18", icon: CalendarDays }
];

const timeline = [
  "Gira de desenvolvimento",
  "Estudo de doutrina",
  "Amaci de Oxóssi",
  "Reunião da diretoria"
];

export function DashboardScene() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <div className="absolute inset-0 bg-[linear-gradient(115deg,rgba(248,246,240,0.96)_0%,rgba(248,246,240,0.76)_38%,rgba(209,234,226,0.62)_100%)]" />
      <div className="absolute left-1/2 top-24 h-[560px] w-[860px] -translate-x-[10%] rounded-[32px] border border-white/60 bg-white/62 shadow-panel backdrop-blur-xl max-lg:left-[45%] max-lg:top-28 max-lg:w-[720px] max-md:left-[18%] max-md:top-24 max-md:w-[640px]">
        <div className="flex h-14 items-center justify-between border-b border-border/70 px-5">
          <div className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full bg-[#ef6a4d]" />
            <span className="h-3 w-3 rounded-full bg-[#f2ba45]" />
            <span className="h-3 w-3 rounded-full bg-[#1b9b77]" />
          </div>
          <div className="h-7 w-44 rounded-md bg-muted/80" />
        </div>

        <div className="grid grid-cols-[190px_1fr] gap-0">
          <aside className="min-h-[506px] border-r border-border/70 p-4">
            <div className="mb-5 h-9 rounded-md bg-primary/12" />
            <div className="space-y-3">
              {["Dashboard", "Usuários", "Estudos", "Mensalidades", "Configurações"].map(
                (item, index) => (
                  <div
                    key={item}
                    className={`h-9 rounded-md ${
                      index === 0 ? "bg-primary text-primary" : "bg-white/72"
                    }`}
                  />
                )
              )}
            </div>
          </aside>

          <main className="p-5">
            <div className="mb-5 flex items-start justify-between">
              <div>
                <div className="mb-2 h-5 w-40 rounded bg-foreground/12" />
                <div className="h-3 w-64 rounded bg-muted" />
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-md bg-accent/18 text-accent">
                <Bell className="h-5 w-5" />
              </div>
            </div>

            <div className="mb-5 grid grid-cols-4 gap-3">
              {modules.map((module) => (
                <div key={module.label} className="rounded-lg border border-border/80 bg-white/78 p-3">
                  <module.icon className="mb-4 h-5 w-5 text-primary" />
                  <div className="font-mono text-2xl font-semibold">{module.value}</div>
                  <div className="mt-1 h-2 w-16 rounded bg-muted" />
                </div>
              ))}
            </div>

            <div className="grid grid-cols-[1.2fr_0.8fr] gap-4">
              <div className="rounded-lg border border-border/80 bg-white/78 p-4">
                <div className="mb-4 flex items-center gap-2 text-sm font-semibold">
                  <CalendarDays className="h-4 w-4 text-primary" />
                  Próximos compromissos
                </div>
                <div className="space-y-3">
                  {timeline.map((item, index) => (
                    <div key={item} className="flex items-center gap-3">
                      <span className="flex h-7 w-7 items-center justify-center rounded-md bg-primary/10 font-mono text-xs text-primary">
                        {index + 1}
                      </span>
                      <div className="flex-1">
                        <div className="h-3 w-44 rounded bg-foreground/12" />
                        <div className="mt-2 h-2 w-28 rounded bg-muted" />
                      </div>
                      <CheckCircle2 className="h-4 w-4 text-primary" />
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-4">
                <div className="rounded-lg border border-border/80 bg-white/78 p-4">
                  <div className="mb-4 flex items-center gap-2 text-sm font-semibold">
                    <ShieldCheck className="h-4 w-4 text-primary" />
                    Isolamento
                  </div>
                  <div className="space-y-2">
                    <div className="h-2 rounded bg-primary/20" />
                    <div className="h-2 w-4/5 rounded bg-muted" />
                    <div className="h-2 w-2/3 rounded bg-muted" />
                  </div>
                </div>
                <div className="rounded-lg border border-border/80 bg-white/78 p-4">
                  <div className="mb-3 flex items-center gap-2 text-sm font-semibold">
                    <CreditCard className="h-4 w-4 text-accent" />
                    Cobranças
                  </div>
                  <div className="font-mono text-2xl font-semibold">R$ 4.820</div>
                  <div className="mt-3 h-2 w-full rounded bg-muted">
                    <div className="h-2 w-3/4 rounded bg-accent" />
                  </div>
                </div>
              </div>
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}
