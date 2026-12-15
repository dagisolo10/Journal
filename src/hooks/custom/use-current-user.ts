"use client";

import { dexie } from "@/lib/dexie/dexie";
import { SEED_USERS, seedUsersIfMissing } from "@/lib/dexie/seed";
import { useLiveQuery } from "dexie-react-hooks";
import { useCallback, useEffect, useMemo, useState } from "react";

const STORAGE_KEY = "journal:active-user";

const SEEDED_USERS = SEED_USERS;

export function useCurrentUser() {
    const users = useLiveQuery(() => dexie.user.toArray());
    const [activeId, setActiveId] = useState<string | null>(null);

    useEffect(() => {
        const stored = window.localStorage.getItem(STORAGE_KEY);
        if (stored) queueMicrotask(() => setActiveId(stored));
    }, []);

    useEffect(() => void seedUsersIfMissing(), []);

    const availableUsers = useMemo(() => SEEDED_USERS.map((seed) => users?.find((user) => user.id === seed.id) || seed), [users]);

    const currentUser = useMemo(() => availableUsers.find((user) => user.id === activeId) || availableUsers[0], [activeId, availableUsers]);

    const selectUser = useCallback((id: string) => {
        setActiveId(id);
        window.localStorage.setItem(STORAGE_KEY, id);
    }, []);

    return { users: availableUsers, currentUser, selectUser };
}
