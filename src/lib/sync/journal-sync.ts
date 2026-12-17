import { dexie } from "@/lib/dexie/dexie";
import { cleanProfileName, JOURNAL_SYNC_OWNER_EVENT, JOURNAL_SYNC_OWNER_KEY, JOURNAL_USER_ID } from "@/lib/journal";
import type { Accomplishment, Entry, Goal, User } from "@/types/models";

type JournalSnapshot = {
    profile: User;
    goals: Goal[];
    entries: Entry[];
    accomplishments: Accomplishment[];
};

function newer<T extends { updatedAt: string }>(local: T | undefined, cloud: T | undefined): T | undefined {
    if (!local) return cloud;
    if (!cloud) return local;
    return Date.parse(local.updatedAt) > Date.parse(cloud.updatedAt) ? local : cloud;
}

function mergeRecords<T extends { id: string; userId: string; updatedAt: string }>(local: T[], cloud: T[]): T[] {
    const merged = new Map<string, T>();
    for (const record of cloud) merged.set(record.id, { ...record, userId: JOURNAL_USER_ID });
    for (const record of local) {
        const current = merged.get(record.id);
        merged.set(record.id, { ...(newer(record, current) ?? record), userId: JOURNAL_USER_ID });
    }
    return [...merged.values()];
}

function mergeProfile(local: User, cloud: User): User {
    const localName = cleanProfileName(local.name);
    const cloudName = cleanProfileName(cloud.name);
    let name: string | undefined;
    let profileUpdatedAt: string;

    if (localName && cloudName) {
        const localWins = Date.parse(local.updatedAt) > Date.parse(cloud.updatedAt);
        name = localWins ? localName : cloudName;
        profileUpdatedAt = localWins ? local.updatedAt : cloud.updatedAt;
    } else if (localName) {
        name = localName;
        profileUpdatedAt = local.updatedAt;
    } else if (cloudName) {
        name = cloudName;
        profileUpdatedAt = cloud.updatedAt;
    } else {
        profileUpdatedAt = newer(local, cloud)?.updatedAt ?? local.updatedAt;
    }

    const localPreferencesAt = local.preferencesUpdatedAt ?? local.updatedAt;
    const cloudPreferencesAt = cloud.preferencesUpdatedAt ?? cloud.updatedAt;
    let preferences = local.preferences;
    let preferencesUpdatedAt = localPreferencesAt;

    if (local.preferences !== undefined && cloud.preferences !== undefined) {
        const localWins = Date.parse(localPreferencesAt) > Date.parse(cloudPreferencesAt);
        preferences = localWins ? local.preferences : cloud.preferences;
        preferencesUpdatedAt = localWins ? localPreferencesAt : cloudPreferencesAt;
    } else if (cloud.preferences !== undefined) {
        preferences = cloud.preferences;
        preferencesUpdatedAt = cloudPreferencesAt;
    }

    const cloudUserId = local.cloudUserId ?? cloud.cloudUserId;
    const merged: User = {
        id: JOURNAL_USER_ID,
        updatedAt: profileUpdatedAt,
        preferencesUpdatedAt,
    };

    if (name) merged.name = name;
    if (preferences !== undefined) merged.preferences = preferences;
    if (cloudUserId) merged.cloudUserId = cloudUserId;

    return merged;
}

function mergeSnapshot(local: JournalSnapshot, cloud: JournalSnapshot): JournalSnapshot {
    return {
        goals: mergeRecords(local.goals, cloud.goals),
        profile: mergeProfile(local.profile, cloud.profile),
        entries: mergeRecords(local.entries, cloud.entries),
        accomplishments: mergeRecords(local.accomplishments, cloud.accomplishments),
    };
}

function stableValue(value: unknown): unknown {
    if (Array.isArray(value)) return value.map(stableValue);
    if (typeof value !== "object" || value === null) return value;
    return Object.fromEntries(
        Object.entries(value)
            .sort(([left], [right]) => left.localeCompare(right))
            .map(([key, item]) => [key, stableValue(item)]),
    );
}

function snapshotFingerprint(snapshot: JournalSnapshot) {
    const { cloudUserId: _ownerId, ...profile } = snapshot.profile;
    return JSON.stringify(
        stableValue({
            profile,
            goals: [...snapshot.goals].sort((left, right) => left.id.localeCompare(right.id)),
            entries: [...snapshot.entries].sort((left, right) => left.id.localeCompare(right.id)),
            accomplishments: [...snapshot.accomplishments].sort((left, right) => left.id.localeCompare(right.id)),
        }),
    );
}

function optionalString(value: unknown): string | undefined {
    return typeof value === "string" ? value : undefined;
}

function normalizeGoal(goal: Goal): Goal {
    return {
        ...goal,
        userId: JOURNAL_USER_ID,
        description: optionalString(goal.description),
        targetDate: optionalString(goal.targetDate),
        deletedAt: goal.deletedAt ?? null,
        accomplishedAt: goal.accomplishedAt ?? null,
    };
}

function normalizeEntry(entry: Entry): Entry {
    return {
        ...entry,
        userId: JOURNAL_USER_ID,
        title: optionalString(entry.title),
        deletedAt: entry.deletedAt ?? null,
    };
}

function normalizeAccomplishment(item: Accomplishment): Accomplishment {
    return {
        ...item,
        userId: JOURNAL_USER_ID,
        description: optionalString(item.description),
        deletedAt: item.deletedAt ?? null,
    };
}

function toLocalSnapshot(cloud: JournalSnapshot): JournalSnapshot {
    const profile: User = {
        ...cloud.profile,
        id: JOURNAL_USER_ID,
        preferences: cloud.profile.preferences ?? undefined,
        preferencesUpdatedAt: optionalString(cloud.profile.preferencesUpdatedAt),
    };
    const name = cleanProfileName(cloud.profile.name);
    if (name) profile.name = name;
    else delete profile.name;

    return {
        goals: cloud.goals.map(normalizeGoal),
        entries: cloud.entries.map(normalizeEntry),
        accomplishments: cloud.accomplishments.map(normalizeAccomplishment),
        profile,
    };
}

async function readLocalSnapshot(): Promise<JournalSnapshot> {
    const [profile, entries, goals, accomplishments] = await Promise.all([dexie.user.get(JOURNAL_USER_ID), dexie.entry.toArray(), dexie.goal.toArray(), dexie.accomplishment.toArray()]);
    const epoch = new Date(0).toISOString();
    return {
        goals: goals.map(normalizeGoal),
        entries: entries.map(normalizeEntry),
        accomplishments: accomplishments.map(normalizeAccomplishment),
        profile: profile ?? { id: JOURNAL_USER_ID, updatedAt: epoch, preferencesUpdatedAt: epoch },
    };
}

function localOwnerId(profile: User): string | undefined {
    const storedOwner = typeof window === "undefined" ? null : window.localStorage.getItem(JOURNAL_SYNC_OWNER_KEY);
    return profile.cloudUserId ?? storedOwner ?? undefined;
}

function bindOwner(ownerId: string) {
    if (typeof window === "undefined") return;
    const current = window.localStorage.getItem(JOURNAL_SYNC_OWNER_KEY);
    if (current === ownerId) return;
    window.localStorage.setItem(JOURNAL_SYNC_OWNER_KEY, ownerId);
    window.dispatchEvent(new Event(JOURNAL_SYNC_OWNER_EVENT));
}

async function mergeCloudIntoLocal(cloud: JournalSnapshot, bindOwnerId?: string): Promise<JournalSnapshot> {
    return dexie.transaction("rw", [dexie.user, dexie.entry, dexie.goal, dexie.accomplishment], async () => {
        const local = await readLocalSnapshot();
        const merged = mergeSnapshot(local, cloud);

        if (bindOwnerId) {
            merged.profile = { ...merged.profile, cloudUserId: local.profile.cloudUserId ?? bindOwnerId };
        }

        const existingProfile = await dexie.user.get(JOURNAL_USER_ID);
        if (JSON.stringify(existingProfile) !== JSON.stringify(merged.profile)) await dexie.user.put(merged.profile);

        for (const entry of merged.entries) {
            const existing = await dexie.entry.get(entry.id);
            if (JSON.stringify(existing) !== JSON.stringify(entry)) await dexie.entry.put(entry);
        }
        for (const goal of merged.goals) {
            const existing = await dexie.goal.get(goal.id);
            if (JSON.stringify(existing) !== JSON.stringify(goal)) await dexie.goal.put(goal);
        }
        for (const item of merged.accomplishments) {
            const existing = await dexie.accomplishment.get(item.id);
            if (JSON.stringify(existing) !== JSON.stringify(item)) await dexie.accomplishment.put(item);
        }

        return merged;
    });
}

async function requestSnapshot(method: "GET" | "PUT", body?: JournalSnapshot): Promise<JournalSnapshot> {
    if (typeof navigator !== "undefined" && !navigator.onLine) throw new Error("Waiting for an internet connection.");

    const response = await fetch("/api/sync", {
        method,
        cache: "no-store",
        credentials: "same-origin",
        body: body ? JSON.stringify(body) : undefined,
        headers: body ? { "Content-Type": "application/json" } : undefined,
    });

    if (response.status === 409) {
        const body = (await response.json().catch(() => null)) as { code?: string; ownerId?: string } | null;
        if (body?.code === "JOURNAL_ACCOUNT_MISMATCH") {
            if (body.ownerId) bindOwner(body.ownerId);
            throw new Error("JOURNAL_ACCOUNT_MISMATCH");
        }
    }
    if (response.status === 401) throw new Error("Sign in to sync this journal.");
    if (!response.ok) throw new Error(`Journal sync failed (${response.status}).`);
    return toLocalSnapshot((await response.json()) as JournalSnapshot);
}

let activeSync: Promise<void> | null = null;
let queuedUserId: string | null = null;

async function syncOnce(userId: string) {
    const local = await readLocalSnapshot();
    const existingOwner = localOwnerId(local.profile);
    if (existingOwner && existingOwner !== userId) throw new Error("JOURNAL_ACCOUNT_MISMATCH");

    const cloud = await requestSnapshot("GET");
    const merged = await mergeCloudIntoLocal(cloud, local.profile.cloudUserId ? undefined : userId);
    bindOwner(userId);

    if (snapshotFingerprint(merged) === snapshotFingerprint(cloud)) return;

    const canonicalCloud = await requestSnapshot("PUT", merged);
    await mergeCloudIntoLocal(canonicalCloud);
}

export function syncJournal(userId: string) {
    if (typeof navigator !== "undefined" && !navigator.onLine) return Promise.resolve();
    if (!userId) return Promise.reject(new Error("Sign in to sync this journal."));

    queuedUserId = userId;
    if (activeSync) return activeSync;

    activeSync = (async () => {
        while (queuedUserId) {
            const nextUserId = queuedUserId;
            queuedUserId = null;
            await syncOnce(nextUserId);
        }
    })().finally(() => {
        activeSync = null;
        queuedUserId = null;
    });
    return activeSync;
}
