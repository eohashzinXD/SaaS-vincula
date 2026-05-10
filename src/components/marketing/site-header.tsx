import Link from "next/link";

import { Building2, LogIn } from "lucide-react";

export function SiteHeader() {
  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-white/30 bg-white/82 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-3" aria-label="Víncula">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Building2 className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="text-lg font-semibold tracking-normal">Víncula</span>
        </Link>

        <nav className="hidden items-center gap-7 text-sm font-medium text-muted-foreground md:flex">
          <Link href="/#modulos">Módulos</Link>
          <Link href="/#gestao">Gestão</Link>
          <Link href="/precos">Preços</Link>
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href="/demo-vincula/login"
            className="hidden h-10 items-center gap-2 rounded-md px-3 text-sm font-medium text-muted-foreground transition hover:bg-muted hover:text-foreground sm:inline-flex"
          >
            <LogIn className="h-4 w-4" aria-hidden="true" />
            Entrar
          </Link>
          <Link
            href="/cadastro"
            className="inline-flex h-10 items-center rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90"
          >
            Criar conta
          </Link>
        </div>
      </div>
    </header>
  );
}
