import createMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";
import { routing } from "./i18n/routing";

const intlMiddleware = createMiddleware(routing);

export default function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Bypass API, simulator, static assets, metadata routes
  if (
    pathname.startsWith("/api") ||
    pathname.startsWith("/checkout-simulator") ||
    pathname.startsWith("/_next") ||
    pathname.startsWith("/sitemap") ||
    pathname.startsWith("/robots") ||
    pathname.startsWith("/manifest") ||
    /\.(?:svg|png|jpg|jpeg|gif|webp|avif|ico|json|xml|txt|js|css|woff2?)$/i.test(pathname)
  ) {
    return NextResponse.next();
  }

  const response = intlMiddleware(request);

  // Determine active locale from path or NEXT_LOCALE cookie
  const pathLocale = pathname.startsWith("/en")
    ? "en"
    : pathname.startsWith("/id")
      ? "id"
      : request.cookies.get("NEXT_LOCALE")?.value === "en"
        ? "en"
        : "id";

  // Set default currency cookie ONLY on first visit when TL_CURRENCY is not set yet
  if (!request.cookies.get("TL_CURRENCY")) {
    const defaultCurrency = pathLocale === "en" ? "USD" : "IDR";
    response.cookies.set("TL_CURRENCY", defaultCurrency, {
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
      sameSite: "lax",
    });
  }

  return response;
}

export const config = {
  matcher: ["/((?!api|checkout-simulator|_next|_vercel|.*\\..*).*)"],
};
