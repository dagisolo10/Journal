"use client";

import { isDateString } from "@/lib/dexie/backup";
import { dexie } from "@/lib/dexie/dexie";
import { JOURNAL_USER_ID } from "@/lib/journal";
import { DEFAULT_PREFERENCES, getPreferences } from "@/lib/preferences";
import type { User, UserPreferencesPatch } from "@/types/models";
import { useLiveQuery } from "dexie-react-hooks";
import { useCallback, useEffect, useState } from "react";

const MIGRATION_KEY = "journal:single-user-migrated-v1";
const EPOCH = new Date(0).toISOString();

// Epoch timestamps keep imported backups able to override synthetic/default values.
const DEFAULT_USER: User = {
    id: JOURNAL_USER_ID,
    name: "You",
    updatedAt: EPOCH,
    preferences: DEFAULT_PREFERENCES,
    preferencesUpdatedAt: EPOCH,
};

let ensuring: Promise<void> | null = null;

async function ensureUser() {
    if (ensuring) return ensuring;

    ensuring = (async () => {
        const existing = await dexie.user.get(JOURNAL_USER_ID);

        if (!existing) {
            const legacy = (await dexie.user.toArray())[0];
            await dexie.user.put({ ...DEFAULT_USER, name: legacy?.name?.trim() || DEFAULT_USER.name });
        } else if (!isDateString(existing.updatedAt)) {
            // Older local rows predate `updatedAt`; mark them as stale so a backup can win.
            await dexie.user.put({
                ...DEFAULT_USER,
                ...existing,
                preferences: getPreferences(existing),
                updatedAt: DEFAULT_USER.updatedAt,
                preferencesUpdatedAt: isDateString(existing.preferencesUpdatedAt) ? existing.preferencesUpdatedAt : DEFAULT_USER.preferencesUpdatedAt,
            });
        }

        if (typeof window === "undefined" || window.localStorage.getItem(MIGRATION_KEY)) return;

        const legacyIds = (await dexie.user.toArray()).filter((user) => user.id !== JOURNAL_USER_ID).map((user) => user.id);

        if (legacyIds.length) {
            await dexie.transaction("rw", [dexie.goal, dexie.entry, dexie.accomplishment, dexie.user], async () => {
                await Promise.all([
                    dexie.goal.where("userId").anyOf(legacyIds).modify({ userId: JOURNAL_USER_ID }),
                    dexie.entry.where("userId").anyOf(legacyIds).modify({ userId: JOURNAL_USER_ID }),
                    dexie.accomplishment.where("userId").anyOf(legacyIds).modify({ userId: JOURNAL_USER_ID }),
                    dexie.user.where("id").anyOf(legacyIds).delete(),
                ]);
            });
        }
        window.localStorage.setItem(MIGRATION_KEY, "1");
    })().finally(() => {
        // keep resolved promise to avoid repeated work; allow future calls to no-op
    });
    return ensuring;
}

export function useCurrentUser() {
    const [ready, setReady] = useState(false);
    const user = useLiveQuery(() => dexie.user.get(JOURNAL_USER_ID));

    useEffect(() => void ensureUser().then(() => setReady(true)), []);

    const writeUser = useCallback(async (patch: Partial<User>, touch: "profile" | "preferences") => {
        const existing = await dexie.user.get(JOURNAL_USER_ID);
        const now = new Date().toISOString();
        const profileUpdatedAt = touch === "profile" ? now : existing?.updatedAt ?? DEFAULT_USER.updatedAt;
        const preferencesUpdatedAt = touch === "preferences" ? now : existing?.preferencesUpdatedAt ?? existing?.updatedAt ?? DEFAULT_USER.preferencesUpdatedAt;

        await dexie.user.put({
            ...DEFAULT_USER,
            ...existing,
            ...patch,
            id: JOURNAL_USER_ID,
            updatedAt: isDateString(profileUpdatedAt) ? profileUpdatedAt : DEFAULT_USER.updatedAt,
            preferencesUpdatedAt: isDateString(preferencesUpdatedAt) ? preferencesUpdatedAt : DEFAULT_USER.preferencesUpdatedAt,
        });
    }, []);

    const updateName = useCallback(
        async (name: string) => {
            const trimmed = name.trim();
            if (!trimmed) return;
            await writeUser({ name: trimmed }, "profile");
        },
        [writeUser],
    );

    const updatePreferences = useCallback(
        async (patch: UserPreferencesPatch) => {
            const existing = await dexie.user.get(JOURNAL_USER_ID);
            const current = getPreferences(existing);

            await writeUser(
                {
                    preferences: {
                        background: { ...current.background, ...(patch.background ?? {}) },
                    },
                },
                "preferences",
            );
        },
        [writeUser],
    );

    const resolvedUser = user ?? (ready ? DEFAULT_USER : undefined);

    return {
        currentUser: resolvedUser,
        preferences: getPreferences(resolvedUser),
        updateName,
        updatePreferences,
    };
}
