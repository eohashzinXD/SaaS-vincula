"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { Building2 } from "lucide-react";

import type { DashboardNavItem } from "@/components/dashboard/dashboard-nav";

type DashboardSidebarProps = {
  slug: string;
  tenantName: string;
  items: DashboardNavItem[];
};

function isActive(pathname: string, href: string, slug: string) {
  const fullHref = `/${slug}/${href}`;

  if (href === "dashboard") {
    return pathname === fullHref;
  }

  return pathname === fullHref || pathname.startsWith(`${fullHref}/`);
}

export function DashboardSidebar({ slug, tenantName, items }: DashboardSidebarProps) {
  const pathname = usePathname();

  return (
    <aside className="hidden min-h-screen w-72 shrink-0 border-r border-border bg-white lg:block">
      <div className="sticky top-0 flex h-screen flex-col">
        <div className="border-b border-border p-5">
          <Link href={`/${slug}/dashboard`} className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Building2 className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span className="block text-base font-semibold">Víncula</span>
              <span className="block truncate text-sm text-muted-foreground">
                {tenantName}
              </span>
            </span>
          </Link>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto p-3">
          {items.map((item) => {
            const active = isActive(pathname, item.href, slug);
            const href = `/${slug}/${item.href}`;

            return (
              <Link
                key={item.href}
                href={href}
                className={`flex h-10 items-center gap-3 rounded-md px-3 text-sm font-medium transition ${
                  active
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                <item.icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </aside>
  );
}
