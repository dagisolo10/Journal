"use client";

import type { JournalBackup } from "@/lib/dexie/backup";
import { isDateString, isJournalBackup } from "@/lib/dexie/backup";
import { dexie } from "@/lib/dexie/dexie";
import { cleanProfileName, JOURNAL_USER_ID } from "@/lib/journal";
import type { Accomplishment, Entry, Goal, User } from "@/types/models";
import { isAfter } from "date-fns";

const EPOCH = new Date(0).toISOString();

const FALLBACK_USER: User = {
    id: JOURNAL_USER_ID,
    updatedAt: EPOCH,
    preferencesUpdatedAt: EPOCH,
};

type SyncAble = {
    id: string;
    updatedAt: string;
};

type SyncTable<T extends SyncAble> = {
    put(item: T): Promise<unknown>;
    get(id: string): Promise<T | undefined>;
};

export async function importBackup(backup: JournalBackup) {
    if (!isJournalBackup(backup)) {
        throw new Error("That file is not a supported Journal backup.");
    }

    const users = normalizeUsers(backup.data.users);
    const goals = backup.data.goals.map((goal) => ({ ...goal, userId: JOURNAL_USER_ID }));
    const entries = backup.data.entries.map((entry) => ({ ...entry, userId: JOURNAL_USER_ID }));
    const accomplishments = backup.data.accomplishments.map((item) => ({ ...item, userId: JOURNAL_USER_ID }));
    const deletions = backup.data.deletions ?? [];

    await dexie.transaction("rw", dexie.user, dexie.goal, dexie.entry, dexie.accomplishment, dexie.deletion, async () => {
        await syncUser(users[0]);
        await sync<Goal>(dexie.goal, goals);
        await sync<Entry>(dexie.entry, entries);
        await sync<Accomplishment>(dexie.accomplishment, accomplishments);

        for (const deletion of deletions) {
            const existing = await dexie.deletion.get(deletion.id);
            if (!existing || !isDateString(existing.updatedAt) || isAfter(deletion.updatedAt, existing.updatedAt)) {
                await dexie.deletion.put(deletion);
            }
            // Tombstone wins over imported live records.
            if (deletion.type === "entry") await dexie.entry.delete(deletion.id);
            if (deletion.type === "goal") {
                await dexie.goal.delete(deletion.id);
                await dexie.accomplishment.where("goalId").equals(deletion.id).delete();
            }
            if (deletion.type === "accomplishment") await dexie.accomplishment.delete(deletion.id);
        }
    });
}

function normalizeUsers(users: User[]): User[] {
    const latest = users.reduce<User | undefined>((current, user) => {
        if (!current) return user;
        return Date.parse(user.updatedAt) > Date.parse(current.updatedAt) ? user : current;
    }, undefined);

    return latest ? [{ ...latest, id: JOURNAL_USER_ID }] : [];
}

async function syncUser(backedUp?: User) {
    if (!backedUp) return;

    const existing = await dexie.user.get(JOURNAL_USER_ID);
    const incomingProfileAt = backedUp.updatedAt;
    const currentProfileAt = existing?.updatedAt;
    const profileWins = !isDateString(currentProfileAt) || isAfter(incomingProfileAt, currentProfileAt);

    const incomingPreferencesAt = backedUp.preferencesUpdatedAt ?? backedUp.updatedAt;
    const currentPreferencesAt = existing?.preferencesUpdatedAt ?? existing?.updatedAt;
    const preferencesWins = backedUp.preferences !== undefined && (!isDateString(currentPreferencesAt) || isAfter(incomingPreferencesAt, currentPreferencesAt));

    const backedUpName = cleanProfileName(backedUp.name);
    const existingName = cleanProfileName(existing?.name);
    const nextName = profileWins ? (backedUpName ?? existingName) : (existingName ?? backedUpName);
    const nextUpdatedAt = profileWins ? incomingProfileAt : (currentProfileAt ?? FALLBACK_USER.updatedAt);
    const nextPreferences = preferencesWins ? backedUp.preferences : existing?.preferences;
    const nextPreferencesUpdatedAt = preferencesWins ? incomingPreferencesAt : (currentPreferencesAt ?? FALLBACK_USER.preferencesUpdatedAt);

    await dexie.user.put({
        ...FALLBACK_USER,
        id: JOURNAL_USER_ID,
        ...(nextName ? { name: nextName } : {}),
        ...(existing?.cloudUserId ? { cloudUserId: existing.cloudUserId } : {}),
        ...(nextPreferences !== undefined ? { preferences: nextPreferences } : {}),
        updatedAt: isDateString(nextUpdatedAt) ? nextUpdatedAt : FALLBACK_USER.updatedAt,
        preferencesUpdatedAt: isDateString(nextPreferencesUpdatedAt) ? nextPreferencesUpdatedAt : FALLBACK_USER.preferencesUpdatedAt,
    });
}

async function sync<T extends SyncAble>(table: SyncTable<T>, newData: T[]) {
    for (const backedUp of newData) {
        const existing = await table.get(backedUp.id);
        const shouldReplace = !existing || !isDateString(existing.updatedAt) || isAfter(backedUp.updatedAt, existing.updatedAt);

        if (shouldReplace) {
            await table.put(backedUp);
        }
    }
}
