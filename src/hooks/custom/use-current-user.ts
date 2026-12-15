"use client";

import { dexie } from "@/lib/dexie/dexie";
import { User } from "@/types/models";
import { useLiveQuery } from "dexie-react-hooks";
import { useCallback, useEffect, useState } from "react";

const USER_ID = "journal-user";
const DEFAULT_USER: User = { id: USER_ID, name: "You" };
const MIGRATION_KEY = "journal:single-user-migrated-v1";

let ensuring: Promise<void> | null = null;

async function ensureUser() {
    if (ensuring) return ensuring;

    ensuring = (async () => {
        const existing = await dexie.user.get(USER_ID);

        if (!existing) {
            const legacy = (await dexie.user.toArray())[0];
            await dexie.user.put({ id: USER_ID, name: legacy?.name?.trim() || DEFAULT_USER.name });
        }

        if (typeof window === "undefined" || window.localStorage.getItem(MIGRATION_KEY)) return;

        const legacyIds = (await dexie.user.toArray()).filter((user) => user.id !== USER_ID).map((user) => user.id);

        if (legacyIds.length) {
            await dexie.transaction("rw", [dexie.goal, dexie.entry, dexie.accomplishment, dexie.user], async () => {
                await Promise.all([
                    dexie.goal.where("userId").anyOf(legacyIds).modify({ userId: USER_ID }),
                    dexie.entry.where("userId").anyOf(legacyIds).modify({ userId: USER_ID }),
                    dexie.accomplishment.where("userId").anyOf(legacyIds).modify({ userId: USER_ID }),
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
    const user = useLiveQuery(() => dexie.user.get(USER_ID));

    useEffect(() => void ensureUser().then(() => setReady(true)), []);

    const updateName = useCallback(async (name: string) => {
        const trimmed = name.trim();

        if (!trimmed) return;

        await dexie.user.put({ id: USER_ID, name: trimmed });
    }, []);

    return { currentUser: user ?? (ready ? DEFAULT_USER : undefined), updateName };
}
