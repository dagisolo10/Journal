"use client";

import { dexie } from "@/lib/dexie/dexie";
import { showToast } from "@/lib/feedback";
import { cleanProfileName, JOURNAL_SYNC_OWNER_KEY, JOURNAL_USER_ID } from "@/lib/journal";
import { createClient } from "@/lib/supabase/client";
import { syncJournal } from "@/lib/sync/journal-sync";
import { liveQuery } from "dexie";
import { useEffect } from "react";

export default function JournalSync() {
    useEffect(() => {
        let disposed = false;
        let retryDelay = 2000;
        let syncHadError = false;
        let timer: number | undefined;
        let retryTimer: number | undefined;
        let accountMismatchHandled = false;

        const supabase = createClient();

        const rejectOtherAccount = async () => {
            if (accountMismatchHandled) return;

            accountMismatchHandled = true;

            showToast("This journal belongs to another account", "Sign in with the account already linked to this device.", "error");

            await supabase.auth.signOut().catch(() => undefined);

            if (window.location.pathname !== "/account-mismatch") {
                window.location.replace("/account-mismatch");
            }
        };

        const retrySync = () => {
            if (!navigator.onLine) return;

            window.clearTimeout(retryTimer);

            retryTimer = window.setTimeout(() => void runSync(), retryDelay);

            // * increase the delay by double each time it fails
            retryDelay = Math.min(retryDelay * 2, 60000);
        };

        const runSync = async () => {
            if (disposed || !navigator.onLine) return;

            try {
                const { data, error } = await supabase.auth.getUser();
                const { user } = data;

                if (disposed || !navigator.onLine) return;
                if (error) throw error;
                if (!user) return;

                const ownerId = window.localStorage.getItem(JOURNAL_SYNC_OWNER_KEY);
                if (ownerId && ownerId !== user.id) throw new Error("JOURNAL_ACCOUNT_MISMATCH");

                await syncJournal(user.id);

                if (!navigator.onLine) return;

                const localProfile = await dexie.user.get(JOURNAL_USER_ID);
                const localName = cleanProfileName(localProfile?.name);
                const cloudName = cleanProfileName(user.user_metadata?.name ?? user.user_metadata?.full_name);
                if (localName && localName !== cloudName) {
                    const { error: profileError } = await supabase.auth.updateUser({ data: { name: localName } });
                    if (profileError) throw profileError;
                }
                retryDelay = 2000;
                if (syncHadError) showToast("Journal synced", "Your local and cloud journals are up to date.", "success");
                syncHadError = false;
            } catch (syncError) {
                if (!navigator.onLine) return;
                if (syncError instanceof Error && syncError.message === "JOURNAL_ACCOUNT_MISMATCH") {
                    await rejectOtherAccount();
                    return;
                }
                if (syncError instanceof Error && syncError.message === "Sign in to sync this journal.") return;
                if (!syncHadError) showToast("Cloud sync paused", "Your changes are safe on this device. We’ll retry automatically.", "warning");
                syncHadError = true;
                console.error("Journal sync will retry when the app is online or data changes:", syncError);
                retrySync();
            }
        };

        const scheduleSync = () => {
            if (!navigator.onLine) {
                window.clearTimeout(timer);
                window.clearTimeout(retryTimer);
                return;
            }
            window.clearTimeout(timer);
            window.clearTimeout(retryTimer);
            timer = window.setTimeout(() => void runSync(), 500);
        };

        const subscription = liveQuery(() => Promise.all([dexie.user.toArray(), dexie.entry.toArray(), dexie.goal.toArray(), dexie.accomplishment.toArray()])).subscribe({
            next: scheduleSync,
            error: (error) => console.error("Could not watch local journal changes:", error),
        });

        const {
            data: { subscription: authSubscription },
        } = supabase.auth.onAuthStateChange((event) => {
            if (event === "SIGNED_IN" || event === "TOKEN_REFRESHED") {
                window.setTimeout(scheduleSync, 0);
            }
        });

        window.addEventListener("online", scheduleSync);
        window.addEventListener("offline", scheduleSync);
        window.addEventListener("focus", scheduleSync);
        const pollTimer = window.setInterval(() => {
            if (!document.hidden) scheduleSync();
        }, 120000);
        void runSync();

        return () => {
            disposed = true;
            window.clearTimeout(timer);
            window.clearTimeout(retryTimer);
            window.clearInterval(pollTimer);
            subscription.unsubscribe();
            authSubscription.unsubscribe();
            window.removeEventListener("online", scheduleSync);
            window.removeEventListener("offline", scheduleSync);
            window.removeEventListener("focus", scheduleSync);
        };
    }, []);

    return null;
}
