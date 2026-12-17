"use client";

import { dexie } from "@/lib/dexie/dexie";
import { JOURNAL_RESET_PENDING_KEY, JOURNAL_SYNC_OWNER_EVENT, JOURNAL_SYNC_OWNER_KEY } from "@/lib/journal";

export async function clearLocalJournal() {
    await dexie.transaction("rw", dexie.user, dexie.goal, dexie.entry, dexie.accomplishment, dexie.deletion, async () => {
        await Promise.all([dexie.user.clear(), dexie.goal.clear(), dexie.entry.clear(), dexie.accomplishment.clear(), dexie.deletion.clear()]);
    });

    if (typeof window === "undefined") return;

    window.localStorage.removeItem(JOURNAL_SYNC_OWNER_KEY);
    window.localStorage.removeItem(JOURNAL_RESET_PENDING_KEY);
    window.dispatchEvent(new Event(JOURNAL_SYNC_OWNER_EVENT));
}

export async function clearLocalJournalData() {
    await dexie.transaction("rw", dexie.goal, dexie.entry, dexie.accomplishment, dexie.deletion, async () => {
        await Promise.all([dexie.goal.clear(), dexie.entry.clear(), dexie.accomplishment.clear(), dexie.deletion.clear()]);
    });

    if (typeof window === "undefined") return;

    window.localStorage.removeItem(JOURNAL_RESET_PENDING_KEY);
}
