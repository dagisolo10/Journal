import { createServerClient } from "@supabase/ssr";
import { JOURNAL_OWNER_COOKIE } from "@/lib/journal";
import { NextResponse, type NextRequest } from "next/server";

export async function updateSession(request: NextRequest) {
    let supabaseResponse = NextResponse.next({ request });

    const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
        cookies: {
            getAll() {
                return request.cookies.getAll();
            },
            setAll(cookiesToSet, headers) {
                cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
                supabaseResponse = NextResponse.next({ request });
                cookiesToSet.forEach(({ name, value, options }) => supabaseResponse.cookies.set(name, value, options));
                Object.entries(headers).forEach(([key, value]) => supabaseResponse.headers.set(key, value));
            },
        },
    });

    const claims = await supabase.auth.getClaims();

    const pathname = request.nextUrl.pathname;
    const isApiRoute = pathname.startsWith("/api");
    const isHomeRoute = pathname === "/";
    const isAuthRoute = pathname === "/auth" || pathname === "/auth/callback";
    const isAccountMismatchRoute = pathname === "/account-mismatch";
    const ownerId = request.cookies.get(JOURNAL_OWNER_COOKIE)?.value;
    const signedInUserId = claims.data?.claims?.sub;

    if (ownerId && typeof signedInUserId === "string" && ownerId !== signedInUserId && !isAccountMismatchRoute && !isApiRoute && !isAuthRoute) {
        const url = request.nextUrl.clone();
        url.pathname = "/account-mismatch";
        return NextResponse.redirect(url);
    }

    if (!signedInUserId && !isHomeRoute && !isAuthRoute && !isAccountMismatchRoute && !isApiRoute) {
        const url = request.nextUrl.clone();
        url.pathname = "/";
        return NextResponse.redirect(url);
    }

    return supabaseResponse;
}
