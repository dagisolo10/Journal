"use client";

import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { clearLocalJournal } from "@/lib/dexie/clear";
import { exportBackup } from "@/lib/dexie/export";
import { showToast, withToast } from "@/lib/feedback";
import { createClient } from "@/lib/supabase/client";
import { Download, LogOut } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

export default function AccountMismatchPage() {
    const supabase = createClient();
    const [switching, setSwitching] = useState(false);
    const [confirmOpen, setConfirmOpen] = useState(false);

    async function clearDeviceAndSignOut() {
        setSwitching(true);
        setConfirmOpen(false);
        try {
            const response = await fetch("/api/sync", { method: "DELETE", credentials: "same-origin" });
            if (!response.ok && response.status !== 401) throw new Error(`Could not release this device (${response.status}).`);

            const { error } = await supabase.auth.signOut();
            if (error) throw error;

            await clearLocalJournal();
            window.location.replace("/");
        } catch (error) {
            console.error("Could not switch account:", error);
            showToast("Could not clear this device", "Please try again.", "error");
            setSwitching(false);
        }
    }

    const downloadBackup = async () => withToast(exportBackup, { success: "Backup downloaded", failure: "Could not export backup" });

    return (
        <main className="page flex min-h-[70vh] items-center justify-center">
            <section className="panel w-full max-w-lg space-y-5 p-8 text-center sm:p-10">
                <p className="editorial-kicker">This device</p>
                <h1 className="font-britney-bold text-4xl">Journal linked elsewhere.</h1>
                <p className="text-paper-muted text-sm leading-relaxed">The local journal on this device belongs to a different cloud account. Sign in with that account to keep its entries private and in sync.</p>
                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                    <Button type="button" onClick={() => void downloadBackup()} variant="outline" className="rounded-full px-5">
                        <Download className="size-4" />
                        Download backup
                    </Button>
                    <Button type="button" onClick={() => setConfirmOpen(true)} disabled={switching} className="bg-paper text-ink hover:bg-paper/90 rounded-full px-5 font-semibold">
                        <LogOut className="size-4" />
                        {switching ? "Clearing..." : "Use another account"}
                    </Button>
                </div>
                <Link href="/" className="text-paper-muted hover:text-paper inline-flex min-h-11 items-center justify-center px-4 text-xs font-semibold tracking-wide transition-colors">
                    Return to sign in
                </Link>

                <AlertDialog open={confirmOpen} onOpenChange={(open) => !switching && setConfirmOpen(open)}>
                    <AlertDialogContent size="sm" className="bg-ink!">
                        <AlertDialogHeader>
                            <AlertDialogTitle className="font-britney-bold text-2xl">Clear this device?</AlertDialogTitle>
                            <AlertDialogDescription className="text-paper-muted">
                                This signs you out and deletes the local journal saved on this device so another account can start fresh. Download a backup first if you want to keep a copy.
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel className="text-paper-muted rounded-full" disabled={switching}>
                                Cancel
                            </AlertDialogCancel>
                            <AlertDialogAction className="bg-paper text-ink hover:bg-paper/90 rounded-full px-5 font-semibold" disabled={switching} onClick={() => void clearDeviceAndSignOut()}>
                                {switching ? "Clearing..." : "Clear and sign out"}
                            </AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            </section>
        </main>
    );
}
