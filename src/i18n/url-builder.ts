import { routing, type AppPathname, type Locale } from "./routing";

const DYNAMIC_ROUTE_MATCHERS: Array<{
  pattern: RegExp;
  pathname: AppPathname;
  paramName: string;
}> = [
  { pattern: /^\/(?:packages|paket)\/([^/]+)$/, pathname: "/packages/[slug]", paramName: "slug" },
  { pattern: /^\/(?:articles|artikel)\/([^/]+)$/, pathname: "/articles/[slug]", paramName: "slug" },
  {
    pattern: /^\/(?:book|pesan)\/([^/]+)$/,
    pathname: "/book/[departureId]",
    paramName: "departureId",
  },
  { pattern: /^\/checkout\/([^/]+)$/, pathname: "/checkout/[bookingId]", paramName: "bookingId" },
  {
    pattern: /^\/portal\/(?:bookings|pesanan)\/([^/]+)$/,
    pathname: "/portal/bookings/[bookingId]",
    paramName: "bookingId",
  },
];

const STATIC_PACKAGE_SUBROUTES = new Set([
  "/packages/umrah",
  "/packages/hajj",
  "/packages/halal-tour",
  "/paket/umroh",
  "/paket/haji",
  "/paket/tour-halal",
]);

function resolvePathnameTemplate(pathname: AppPathname, targetLocale: Locale): string {
  const entry = routing.pathnames[pathname];
  if (typeof entry === "string") return entry;
  return entry[targetLocale];
}

function stripLocalePrefix(path: string): string {
  if (path === "/id" || path === "/en") return "/";
  if (path.startsWith("/id/")) return path.slice(3);
  if (path.startsWith("/en/")) return path.slice(3);
  return path;
}

/**
 * Pure helper: converts an internal pathname (or actual browser pathname) plus query params
 * into a localized URL string for targetLocale, preserving dynamic segments and query strings.
 */
export function buildLocalizedUrl(
  internalPathname: string,
  targetLocale: Locale,
  searchParams?: URLSearchParams | Record<string, string>,
  browserPathname?: string,
): string {
  const qs =
    searchParams instanceof URLSearchParams
      ? searchParams.toString()
      : searchParams
        ? new URLSearchParams(searchParams).toString()
        : "";
  const querySuffix = qs ? `?${qs}` : "";

  // If next-intl usePathname() returned a template like "/packages/[slug]", use browserPathname to resolve real params
  const candidatePath =
    internalPathname.includes("[") && browserPathname
      ? stripLocalePrefix(browserPathname)
      : internalPathname;

  let targetPath: string | null = null;

  if (!STATIC_PACKAGE_SUBROUTES.has(candidatePath)) {
    for (const matcher of DYNAMIC_ROUTE_MATCHERS) {
      const match = candidatePath.match(matcher.pattern);
      if (match && match[1] && !match[1].startsWith("[")) {
        const template = resolvePathnameTemplate(matcher.pathname, targetLocale);
        targetPath = template.replace(`[${matcher.paramName}]`, match[1]);
        break;
      }
    }
  }

  if (!targetPath) {
    if (internalPathname in routing.pathnames && !internalPathname.includes("[")) {
      targetPath = resolvePathnameTemplate(internalPathname as AppPathname, targetLocale);
    } else if (candidatePath in routing.pathnames) {
      targetPath = resolvePathnameTemplate(candidatePath as AppPathname, targetLocale);
    } else {
      targetPath = candidatePath.startsWith("/") ? candidatePath : `/${candidatePath}`;
    }
  }

  const normalized = targetPath === "/" ? "" : targetPath;
  return `/${targetLocale}${normalized}${querySuffix}`;
}
