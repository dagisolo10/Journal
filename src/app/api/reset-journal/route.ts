import { prisma } from "@/lib/prisma/prisma";
import { createClient } from "@/lib/supabase/server";
import { NextRequest, NextResponse } from "next/server";

const CONFIRMATION = "DELETE JOURNAL DATA";

export async function POST(request: NextRequest) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });

    let body: unknown;
    try {
        body = await request.json();
    } catch {
        return NextResponse.json({ error: "Confirmation required" }, { status: 400 });
    }
    if (typeof body !== "object" || body === null || !("confirmation" in body) || body.confirmation !== CONFIRMATION) {
        return NextResponse.json({ error: "Confirmation did not match" }, { status: 400 });
    }

    try {
        await prisma.$transaction(async (tx) => {
            // Keep the app profile (name/preferences) and Supabase Auth account.
            await tx.deletion.deleteMany({ where: { userId: data.user.id } });
            await tx.entry.deleteMany({ where: { userId: data.user.id } });
            await tx.accomplishment.deleteMany({ where: { userId: data.user.id } });
            await tx.goal.deleteMany({ where: { userId: data.user.id } });
        });
    } catch {
        // Keep the response generic; database details and connection configuration are private.
        return NextResponse.json({ error: "Cloud reset failed. Local data was left untouched." }, { status: 500 });
    }

    return NextResponse.json({ ok: true });
}
