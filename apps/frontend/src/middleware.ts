import { NextResponse, type NextRequest } from "next/server";
import { LOCALE_COOKIE, stripLocalePrefix } from "../features/i18n/locale-config";

const ENABLED_LOCALES = new Set(["en", "ar"]);
const DEFAULT_LOCALE = "en";

export function middleware(request: NextRequest) {
    const { pathname } = request.nextUrl;
    const { locale, pathname: bare } = stripLocalePrefix(pathname);

    if (locale && ENABLED_LOCALES.has(locale)) {
        const url = request.nextUrl.clone();
        url.pathname = bare;
        const response = NextResponse.rewrite(url);
        response.cookies.set(LOCALE_COOKIE, locale, { path: "/", maxAge: 31536000, sameSite: "lax" });
        response.headers.set("x-arbeitify-locale", locale);
        return response;
    }

    const cookieLocale = request.cookies.get(LOCALE_COOKIE)?.value;
    if (cookieLocale && ENABLED_LOCALES.has(cookieLocale) && cookieLocale !== DEFAULT_LOCALE) {
        return NextResponse.next();
    }

    if (!cookieLocale) {
        const response = NextResponse.next();
        response.cookies.set(LOCALE_COOKIE, DEFAULT_LOCALE, { path: "/", maxAge: 31536000, sameSite: "lax" });
        return response;
    }

    return NextResponse.next();
}

export const config = {
    matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};
