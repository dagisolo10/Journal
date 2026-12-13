"use client";

import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import { useTheme } from "next-themes";
import { useRouter } from "next/navigation";

export function ModeToggle() {
    const router = useRouter();
    const { setTheme } = useTheme();
    const supabase = createClient();

    async function signOut() {
        await supabase.auth.signOut();
        router.refresh();
    }

    return (
        <div className="flex items-center gap-4">
            <Button onClick={signOut}>Signout</Button>
            <Button onClick={() => setTheme("light")}>Light</Button>
            <Button onClick={() => setTheme("dark")}>Dark</Button>
            <Button onClick={() => setTheme("system")}>System</Button>
        </div>
    );
}
