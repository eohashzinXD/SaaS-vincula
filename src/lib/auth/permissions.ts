import { getPrisma } from "@/lib/prisma";

export type EffectiveAccess = {
  roles: string[];
  permissions: string[];
};

export async function getEffectiveAccess(
  userId: string,
  tenantId: string
): Promise<EffectiveAccess> {
  const prisma = getPrisma();

  const [userRoles, directPermissions] = await Promise.all([
    prisma.userRole.findMany({
      where: {
        userId,
        tenantId
      },
      select: {
        role: {
          select: {
            slug: true,
            permissions: {
              where: {
                tenantId
              },
              select: {
                permission: {
                  select: {
                    key: true
                  }
                }
              }
            }
          }
        }
      }
    }),
    prisma.userPermission.findMany({
      where: {
        userId,
        tenantId
      },
      select: {
        permission: {
          select: {
            key: true
          }
        }
      }
    })
  ]);

  const roles = new Set<string>();
  const permissions = new Set<string>();

  for (const userRole of userRoles) {
    roles.add(userRole.role.slug);

    for (const rolePermission of userRole.role.permissions) {
      permissions.add(rolePermission.permission.key);
    }
  }

  for (const directPermission of directPermissions) {
    permissions.add(directPermission.permission.key);
  }

  return {
    roles: [...roles].sort(),
    permissions: [...permissions].sort()
  };
}

export async function hasPermission(
  userId: string,
  tenantId: string,
  permissionKey: string
) {
  const prisma = getPrisma();

  const [rolePermission, directPermission] = await Promise.all([
    prisma.rolePermission.findFirst({
      where: {
        tenantId,
        permission: {
          key: permissionKey
        },
        role: {
          users: {
            some: {
              userId,
              tenantId
            }
          }
        }
      },
      select: {
        permissionId: true
      }
    }),
    prisma.userPermission.findFirst({
      where: {
        userId,
        tenantId,
        permission: {
          key: permissionKey
        }
      },
      select: {
        permissionId: true
      }
    })
  ]);

  return Boolean(rolePermission || directPermission);
}
