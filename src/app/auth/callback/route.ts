import { createClient } from "@/lib/supabase/server";
import { NextRequest, NextResponse } from "next/server";

function redirectNoStore(url: string) {
    const response = NextResponse.redirect(url);
    response.headers.set("Cache-Control", "private, no-store, max-age=0");
    response.headers.set("Pragma", "no-cache");
    return response;
}

export async function GET(request: NextRequest) {
    const { searchParams, origin } = new URL(request.url);
    const code = searchParams.get("code");

    if (!code) {
        return redirectNoStore(`${origin}/auth?error=missing_code`);
    }

    const supabase = await createClient();
    const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);

    if (exchangeError) {
        return redirectNoStore(`${origin}/auth?error=authentication_failed`);
    }

    const { data, error: userError } = await supabase.auth.getUser();

    if (userError || !data.user) {
        return redirectNoStore(`${origin}/auth?error=user_not_found`);
    }

    // Cloud profile rows are created lazily by /api/sync so an OAuth sign-in
    // cannot overwrite a local journal's name or preferences with a fresh timestamp.
    return redirectNoStore(`${origin}/`);
}
