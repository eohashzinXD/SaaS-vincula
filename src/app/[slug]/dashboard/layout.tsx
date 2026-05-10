import { redirect } from "next/navigation";

import { LogOut } from "lucide-react";

import { auth } from "@/auth";
import { filterDashboardNavItems } from "@/components/dashboard/dashboard-nav";
import { DashboardSidebar } from "@/components/dashboard/dashboard-sidebar";
import { MobileDashboardNav } from "@/components/dashboard/mobile-dashboard-nav";
import { resolveTenantContext } from "@/lib/tenant-context";

import { signOutTenantAction } from "./actions";

type DashboardLayoutProps = {
  children: React.ReactNode;
  params: {
    slug: string;
  };
};

export default async function DashboardLayout({
  children,
  params
}: DashboardLayoutProps) {
  const session = await auth();

  if (!session?.user) {
    redirect(`/${params.slug}/login`);
  }

  const tenant = await resolveTenantContext(params.slug);

  if (
    session.user.isSuperAdmin ||
    session.user.tenantId !== tenant.tenantId ||
    session.user.tenantSlug !== params.slug
  ) {
    redirect(`/${params.slug}/login`);
  }

  const signOutAction = signOutTenantAction.bind(null, params.slug);
  const navItems = filterDashboardNavItems(session.user.permissions);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="flex">
        <DashboardSidebar
          slug={params.slug}
          tenantName={tenant.tenantName}
          items={navItems}
        />

        <div className="min-w-0 flex-1">
          <header className="sticky top-0 z-20 border-b border-border bg-background/92 backdrop-blur-xl">
            <div className="flex h-16 items-center justify-between gap-4 px-4 sm:px-6">
              <div className="flex items-center gap-3">
                <MobileDashboardNav slug={params.slug} items={navItems} />
                <div>
                  <div className="text-sm font-semibold">{tenant.tenantName}</div>
                  <div className="text-xs text-muted-foreground">/{params.slug}</div>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="hidden text-right sm:block">
                  <div className="text-sm font-semibold">{session.user.name}</div>
                  <div className="text-xs text-muted-foreground">{session.user.email}</div>
                </div>
                <form action={signOutAction}>
                  <button
                    type="submit"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-border bg-white transition hover:bg-muted"
                    aria-label="Sair"
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                  </button>
                </form>
              </div>
            </div>
          </header>

          <main className="px-4 py-6 sm:px-6">{children}</main>
        </div>
      </div>
    </div>
  );
}
