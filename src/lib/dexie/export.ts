"use client";

import type { JournalBackup } from "@/lib/dexie/backup";
import { BACKUP_VERSION } from "@/lib/dexie/backup";
import { dexie } from "@/lib/dexie/dexie";

export async function exportBackup() {
    const users = (await dexie.user.toArray()).map(({ cloudUserId: _cloudUserId, ...user }) => user);
    const goals = await dexie.goal.toArray();
    const entries = await dexie.entry.toArray();
    const deletions = await dexie.deletion.toArray();
    const accomplishments = await dexie.accomplishment.toArray();

    const backup: JournalBackup = {
        version: BACKUP_VERSION,
        exportedAt: new Date().toISOString(),
        data: { users, goals, entries, accomplishments, deletions },
    };

    const json = JSON.stringify(backup, null, 4);

    const blob = new Blob([json], { type: "application/json" });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `journal-backup-${new Date().toISOString().slice(0, 10)}.json`;
    link.style.display = "none";

    document.body.appendChild(link);
    link.click();
    link.remove();

    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
