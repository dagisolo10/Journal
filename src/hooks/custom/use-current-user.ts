"use client";

import { isDateString } from "@/lib/dexie/backup";
import { dexie } from "@/lib/dexie/dexie";
import { cleanProfileName, JOURNAL_SYNC_OWNER_EVENT, JOURNAL_SYNC_OWNER_KEY, JOURNAL_USER_ID } from "@/lib/journal";
import { DEFAULT_PREFERENCES, getPreferences } from "@/lib/preferences";
import { createClient } from "@/lib/supabase/client";
import type { User, UserPreferencesPatch } from "@/types/models";
import { useLiveQuery } from "dexie-react-hooks";
import { useCallback, useEffect, useState } from "react";

const MIGRATION_KEY = "journal:single-user-migrated-v1";
const EPOCH = new Date(0).toISOString();

// Epoch timestamps keep imported backups able to override synthetic/default values.
const DEFAULT_USER: User = {
    id: JOURNAL_USER_ID,
    updatedAt: EPOCH,
    preferences: DEFAULT_PREFERENCES,
    preferencesUpdatedAt: EPOCH,
};

let ensuring: Promise<void> | null = null;

async function ensureUser() {
    if (ensuring) return ensuring;

    ensuring = (async () => {
        await dexie.transaction("rw", dexie.user, async () => {
            const existing = await dexie.user.get(JOURNAL_USER_ID);
            const existingName = cleanProfileName(existing?.name);

            if (!existing) {
                const users = await dexie.user.toArray();
                const legacy = users.find((user) => user.id !== JOURNAL_USER_ID) ?? users[0];
                const legacyName = cleanProfileName(legacy?.name);
                await dexie.user.put({
                    ...DEFAULT_USER,
                    ...(legacyName ? { name: legacyName } : {}),
                });
            } else {
                const hasPlaceholderName = existing.name !== undefined && existing.name !== existingName;
                const clearingPlaceholder = existingName === undefined && existing.name !== undefined;
                const needsDateFix = !isDateString(existing.updatedAt);

                if (hasPlaceholderName || needsDateFix) {
                    const { name: _name, ...rest } = existing;
                    await dexie.user.put({
                        ...DEFAULT_USER,
                        ...rest,
                        ...(existingName ? { name: existingName } : {}),
                        preferences: getPreferences(existing),
                        updatedAt: needsDateFix || clearingPlaceholder ? DEFAULT_USER.updatedAt : existing.updatedAt,
                        preferencesUpdatedAt: isDateString(existing.preferencesUpdatedAt) ? existing.preferencesUpdatedAt : DEFAULT_USER.preferencesUpdatedAt,
                    });
                }
            }
        });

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
    })().catch((error) => {
        ensuring = null;
        throw error;
    });
    return ensuring;
}

export function useCurrentUser() {
    const [ready, setReady] = useState(false);
    const [storedOwnerId, setStoredOwnerId] = useState<string | null | undefined>(undefined);
    const [sessionUserId, setSessionUserId] = useState<string | null | undefined>(undefined);
    const user = useLiveQuery(() => dexie.user.get(JOURNAL_USER_ID));

    useEffect(() => void ensureUser().then(() => setReady(true)), []);

    useEffect(() => {
        let active = true;
        const supabase = createClient();
        const readOwner = () => setStoredOwnerId(window.localStorage.getItem(JOURNAL_SYNC_OWNER_KEY));
        readOwner();
        window.addEventListener("storage", readOwner);
        window.addEventListener(JOURNAL_SYNC_OWNER_EVENT, readOwner);

        void supabase.auth.getSession().then(({ data: { session } }) => {
            if (active) setSessionUserId(session?.user.id ?? null);
        });
        const {
            data: { subscription },
        } = supabase.auth.onAuthStateChange((_event, session) => {
            setSessionUserId(session?.user.id ?? null);
        });

        return () => {
            active = false;
            window.removeEventListener("storage", readOwner);
            window.removeEventListener(JOURNAL_SYNC_OWNER_EVENT, readOwner);
            subscription.unsubscribe();
        };
    }, []);

    const writeUser = useCallback(async (patch: Partial<User>, touch: "profile" | "preferences") => {
        await dexie.transaction("rw", dexie.user, async () => {
            const existing = await dexie.user.get(JOURNAL_USER_ID);
            const now = new Date().toISOString();
            const profileUpdatedAt = touch === "profile" ? now : (existing?.updatedAt ?? DEFAULT_USER.updatedAt);
            const preferencesUpdatedAt = touch === "preferences" ? now : (existing?.preferencesUpdatedAt ?? existing?.updatedAt ?? DEFAULT_USER.preferencesUpdatedAt);
            const merged = { ...existing, ...patch };
            const { name: _staleName, ...base } = merged;
            const name = cleanProfileName(merged.name);

            await dexie.user.put({
                ...DEFAULT_USER,
                ...base,
                ...(name ? { name } : {}),
                id: JOURNAL_USER_ID,
                updatedAt: isDateString(profileUpdatedAt) ? profileUpdatedAt : DEFAULT_USER.updatedAt,
                preferencesUpdatedAt: isDateString(preferencesUpdatedAt) ? preferencesUpdatedAt : DEFAULT_USER.preferencesUpdatedAt,
            });
        });
    }, []);

    const updateName = useCallback(
        async (name: string) => {
            const trimmed = cleanProfileName(name);
            if (!trimmed) throw new Error("Choose a name that is not the placeholder.");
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

    const ownerId = user?.cloudUserId ?? storedOwnerId;
    const belongsToSignedInAccount = !ownerId || sessionUserId === null || sessionUserId === ownerId;
    const resolvedUser = belongsToSignedInAccount ? (user ?? (ready ? DEFAULT_USER : undefined)) : undefined;
    const currentUser: User | undefined = resolvedUser
        ? (() => {
              const name = cleanProfileName(resolvedUser.name);
              if (name) return { ...resolvedUser, name };
              const { name: _name, ...rest } = resolvedUser;
              return rest;
          })()
        : undefined;

    return {
        updateName,
        updatePreferences,
        currentUser,
        preferences: getPreferences(currentUser),
    };
}
