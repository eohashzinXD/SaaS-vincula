import { type NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";

const PUBLIC_PATHS = new Set(["", "precos", "cadastro"]);
const RESERVED_SEGMENTS = new Set([
  "_next",
  "api",
  "admin",
  "favicon.ico",
  "robots.txt",
  "sitemap.xml"
]);

type TenantResolution =
  | {
      ok: true;
      tenant: {
        id: string;
        slug: string;
        name: string;
        active: boolean;
        suspended: boolean;
      };
    }
  | {
      ok: false;
      status: number;
    };

type SessionToken = {
  tenantId?: string | null;
  tenantSlug?: string | null;
  isSuperAdmin?: boolean;
};

type ResolvedTenant = {
  id: string;
  slug: string;
  name: string;
  active: boolean;
  suspended: boolean;
};

function firstSegment(pathname: string) {
  return pathname.split("/").filter(Boolean)[0] ?? "";
}

function isTenantLogin(pathname: string, slug: string) {
  return pathname === `/${slug}/login`;
}

function isTenantProtected(pathname: string, slug: string) {
  return pathname === `/${slug}/dashboard` || pathname.startsWith(`/${slug}/dashboard/`);
}

async function resolveTenant(request: NextRequest, slug: string): Promise<TenantResolution> {
  const url = request.nextUrl.clone();
  url.pathname = `/api/internal/tenants/${slug}/resolve`;
  url.search = "";

  const response = await fetch(url, {
    headers: {
      "x-vincula-internal": "tenant-resolver"
    },
    cache: "no-store"
  });

  if (!response.ok) {
    return {
      ok: false,
      status: response.status
    };
  }

  const data = (await response.json()) as {
    tenant?: ResolvedTenant;
  };
  const tenant = data.tenant;

  if (!tenant?.id || !tenant.slug) {
    return {
      ok: false,
      status: 404
    };
  }

  return {
    ok: true,
    tenant
  };
}

function responseWithTenantHeaders(request: NextRequest, tenant: TenantResolution & { ok: true }) {
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-tenant-id", tenant.tenant.id);
  requestHeaders.set("x-tenant-slug", tenant.tenant.slug);
  requestHeaders.set("x-tenant-name", tenant.tenant.name);

  return NextResponse.next({
    request: {
      headers: requestHeaders
    }
  });
}

function redirectToTenantLogin(request: NextRequest, slug: string) {
  const loginUrl = request.nextUrl.clone();
  loginUrl.pathname = `/${slug}/login`;
  loginUrl.searchParams.set("callbackUrl", request.nextUrl.pathname);
  return NextResponse.redirect(loginUrl);
}

async function protectAdmin(request: NextRequest) {
  if (request.nextUrl.pathname === "/admin/login") {
    return NextResponse.next();
  }

  const token = (await getToken({
    req: request,
    secret: process.env.AUTH_SECRET
  })) as SessionToken | null;

  if (!token?.isSuperAdmin) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/admin/login";
    loginUrl.searchParams.set("callbackUrl", request.nextUrl.pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const segment = firstSegment(pathname);

  if (PUBLIC_PATHS.has(segment)) {
    return NextResponse.next();
  }

  if (segment === "admin") {
    return protectAdmin(request);
  }

  if (RESERVED_SEGMENTS.has(segment)) {
    return NextResponse.next();
  }

  const resolved = await resolveTenant(request, segment);

  if (!resolved.ok) {
    return new NextResponse(
      resolved.status === 403 ? "Tenant suspenso" : "Tenant nao encontrado",
      {
        status: resolved.status === 403 ? 403 : 404
      }
    );
  }

  if (isTenantLogin(pathname, resolved.tenant.slug)) {
    return responseWithTenantHeaders(request, resolved);
  }

  if (!isTenantProtected(pathname, resolved.tenant.slug)) {
    return responseWithTenantHeaders(request, resolved);
  }

  const token = (await getToken({
    req: request,
    secret: process.env.AUTH_SECRET
  })) as SessionToken | null;

  if (!token) {
    return redirectToTenantLogin(request, resolved.tenant.slug);
  }

  if (
    token.isSuperAdmin ||
    token.tenantId !== resolved.tenant.id ||
    token.tenantSlug !== resolved.tenant.slug
  ) {
    return new NextResponse("Acesso negado", { status: 403 });
  }

  return responseWithTenantHeaders(request, resolved);
}

export const config = {
  matcher: [
    "/((?!api/auth|api/internal|_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml).*)"
  ]
};
