import {
  Bell,
  BookOpen,
  Cake,
  CalendarDays,
  CreditCard,
  FolderTree,
  Landmark,
  LayoutDashboard,
  Music2,
  Settings,
  ShieldCheck,
  Sparkles,
  UsersRound
} from "lucide-react";

export const dashboardNavItems = [
  { label: "Dashboard", href: "dashboard", icon: LayoutDashboard, permission: "dashboard:read" },
  { label: "Estudos", href: "dashboard/estudos", icon: BookOpen, permission: "study:read" },
  { label: "Pontos", href: "dashboard/pontos", icon: Music2, permission: "points:read" },
  { label: "Funções", href: "dashboard/funcoes", icon: ShieldCheck, permission: "functions:read" },
  { label: "Cronogramas", href: "dashboard/cronogramas", icon: CalendarDays, permission: "cronogramas:read" },
  { label: "Amaci", href: "dashboard/amaci", icon: Sparkles, permission: "amaci:read" },
  { label: "Mensalidades", href: "dashboard/mensalidades", icon: CreditCard, permission: "monthly:read" },
  { label: "Notificações", href: "dashboard/notificacoes", icon: Bell, permission: "notifications:read" },
  { label: "Aniversariantes", href: "dashboard/aniversariantes", icon: Cake, permission: "birthdays:read" },
  { label: "Diretoria", href: "dashboard/diretoria", icon: Landmark, permission: "board:read" },
  { label: "Categorias", href: "dashboard/categorias", icon: FolderTree, permission: "categories:manage" },
  { label: "Usuários", href: "dashboard/usuarios", icon: UsersRound, permission: "users:read" },
  { label: "Configurações", href: "dashboard/configuracoes", icon: Settings, permission: "settings:read" }
] as const;

export type DashboardNavItem = (typeof dashboardNavItems)[number];
export type DashboardSection = DashboardNavItem["href"];

export function filterDashboardNavItems(permissions: string[]) {
  return dashboardNavItems.filter((item) => permissions.includes(item.permission));
}

export function permissionForDashboardSection(section: string) {
  return dashboardNavItems.find((item) => item.href === `dashboard/${section}`)?.permission;
}
