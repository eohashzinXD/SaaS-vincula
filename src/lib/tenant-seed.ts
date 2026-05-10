import type { Prisma, PrismaClient } from "@prisma/client";

type PrismaExecutor = PrismaClient | Prisma.TransactionClient;

export const tenantPermissions = [
  { key: "dashboard:read", label: "Ver dashboard" },
  { key: "users:read", label: "Ver usuarios" },
  { key: "users:create", label: "Criar usuarios" },
  { key: "users:update", label: "Editar usuarios" },
  { key: "users:delete", label: "Excluir usuarios" },
  { key: "roles:manage", label: "Gerenciar papeis e permissoes" },
  { key: "categories:manage", label: "Gerenciar categorias" },
  { key: "study:read", label: "Ver estudos" },
  { key: "study:create", label: "Criar estudos" },
  { key: "study:update", label: "Editar estudos" },
  { key: "study:delete", label: "Excluir estudos" },
  { key: "points:read", label: "Ver pontos cantados" },
  { key: "points:create", label: "Criar pontos cantados" },
  { key: "points:update", label: "Editar pontos cantados" },
  { key: "points:delete", label: "Excluir pontos cantados" },
  { key: "functions:read", label: "Ver funcoes" },
  { key: "functions:manage", label: "Gerenciar funcoes" },
  { key: "cronogramas:read", label: "Ver cronogramas" },
  { key: "cronogramas:manage", label: "Gerenciar cronogramas" },
  { key: "amaci:read", label: "Ver amaci" },
  { key: "amaci:manage", label: "Gerenciar amaci" },
  { key: "monthly:read", label: "Ver mensalidades" },
  { key: "monthly:manage", label: "Gerenciar mensalidades" },
  { key: "notifications:read", label: "Ver comunicados" },
  { key: "notifications:manage", label: "Gerenciar comunicados" },
  { key: "birthdays:read", label: "Ver aniversariantes" },
  { key: "board:read", label: "Ver diretoria" },
  { key: "settings:read", label: "Ver configuracoes" },
  { key: "settings:manage", label: "Gerenciar configuracoes" },
  { key: "billing:read", label: "Ver assinatura" },
  { key: "billing:manage", label: "Gerenciar assinatura" }
] as const;

export const defaultCategories = [
  { name: "Doutrina", slug: "doutrina" },
  { name: "Pontos cantados", slug: "pontos-cantados" },
  { name: "Desenvolvimento mediunico", slug: "desenvolvimento-mediunico" },
  { name: "Calendario da casa", slug: "calendario-da-casa" }
] as const;

const adminPermissionKeys = tenantPermissions.map((permission) => permission.key);

const managementPermissionKeys = [
  "dashboard:read",
  "users:read",
  "users:create",
  "users:update",
  "categories:manage",
  "study:read",
  "study:create",
  "study:update",
  "points:read",
  "points:create",
  "points:update",
  "functions:read",
  "functions:manage",
  "cronogramas:read",
  "cronogramas:manage",
  "amaci:read",
  "amaci:manage",
  "monthly:read",
  "monthly:manage",
  "notifications:read",
  "notifications:manage",
  "birthdays:read",
  "board:read",
  "settings:read"
] as const;

export const defaultRoles = [
  {
    name: "Administrador do terreiro",
    slug: "tenant-admin",
    description: "Acesso completo para administrar a casa.",
    permissionKeys: adminPermissionKeys
  },
  {
    name: "Diretoria",
    slug: "diretoria",
    description: "Acesso operacional para gestao da casa.",
    permissionKeys: [...managementPermissionKeys]
  },
  {
    name: "Medium",
    slug: "medium",
    description: "Acesso aos conteudos, cronogramas e comunicados.",
    permissionKeys: [
      "dashboard:read",
      "study:read",
      "points:read",
      "functions:read",
      "cronogramas:read",
      "amaci:read",
      "monthly:read",
      "notifications:read",
      "birthdays:read",
      "board:read"
    ]
  },
  {
    name: "Cambone",
    slug: "cambone",
    description: "Acesso aos conteudos e rotinas de apoio.",
    permissionKeys: [
      "dashboard:read",
      "study:read",
      "points:read",
      "functions:read",
      "cronogramas:read",
      "notifications:read",
      "birthdays:read"
    ]
  },
  {
    name: "Membro",
    slug: "membro",
    description: "Acesso basico aos conteudos liberados pela casa.",
    permissionKeys: [
      "dashboard:read",
      "study:read",
      "points:read",
      "cronogramas:read",
      "notifications:read",
      "birthdays:read"
    ]
  }
] as const;

export async function seedTenantDefaults(prisma: PrismaExecutor, tenantId: string) {
  const permissions = await Promise.all(
    tenantPermissions.map((permission) =>
      prisma.permission.upsert({
        where: { key: permission.key },
        update: {
          label: permission.label,
          description: permission.label
        },
        create: {
          key: permission.key,
          label: permission.label,
          description: permission.label
        }
      })
    )
  );

  const permissionsByKey = new Map(
    permissions.map((permission) => [permission.key, permission])
  );

  const roles = await Promise.all(
    defaultRoles.map((role) =>
      prisma.role.upsert({
        where: {
          tenantId_slug: {
            tenantId,
            slug: role.slug
          }
        },
        update: {
          name: role.name,
          description: role.description
        },
        create: {
          tenantId,
          name: role.name,
          slug: role.slug,
          description: role.description
        }
      })
    )
  );

  const rolesBySlug = new Map(roles.map((role) => [role.slug, role]));

  for (const roleDefinition of defaultRoles) {
    const role = rolesBySlug.get(roleDefinition.slug);

    if (!role) {
      continue;
    }

    for (const permissionKey of roleDefinition.permissionKeys) {
      const permission = permissionsByKey.get(permissionKey);

      if (!permission) {
        continue;
      }

      await prisma.rolePermission.upsert({
        where: {
          roleId_permissionId: {
            roleId: role.id,
            permissionId: permission.id
          }
        },
        update: {
          tenantId
        },
        create: {
          tenantId,
          roleId: role.id,
          permissionId: permission.id
        }
      });
    }
  }

  await Promise.all(
    defaultCategories.map((category) =>
      prisma.category.upsert({
        where: {
          tenantId_slug: {
            tenantId,
            slug: category.slug
          }
        },
        update: {
          name: category.name
        },
        create: {
          tenantId,
          name: category.name,
          slug: category.slug
        }
      })
    )
  );

  const adminRole = rolesBySlug.get("tenant-admin");

  if (!adminRole) {
    throw new Error("Papel tenant-admin nao foi criado.");
  }

  return {
    adminRole,
    roles,
    permissions
  };
}
