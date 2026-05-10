"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { Menu } from "lucide-react";

import type { DashboardNavItem } from "@/components/dashboard/dashboard-nav";

type MobileDashboardNavProps = {
  slug: string;
  items: DashboardNavItem[];
};

export function MobileDashboardNav({ slug, items }: MobileDashboardNavProps) {
  const pathname = usePathname();

  return (
    <details className="lg:hidden">
      <summary className="flex h-10 cursor-pointer list-none items-center gap-2 rounded-md border border-border bg-white px-3 text-sm font-semibold">
        <Menu className="h-4 w-4" aria-hidden="true" />
        Menu
      </summary>
      <div className="absolute left-4 right-4 top-16 z-30 rounded-lg border border-border bg-white p-2 shadow-panel">
        {items.map((item) => {
          const href = `/${slug}/${item.href}`;
          const active = pathname === href || pathname.startsWith(`${href}/`);

          return (
            <Link
              key={item.href}
              href={href}
              className={`flex h-10 items-center gap-3 rounded-md px-3 text-sm font-medium ${
                active ? "bg-primary text-primary-foreground" : "text-muted-foreground"
              }`}
            >
              <item.icon className="h-4 w-4" aria-hidden="true" />
              {item.label}
            </Link>
          );
        })}
      </div>
    </details>
  );
}
