import { cleanProfileName, JOURNAL_OWNER_COOKIE } from "@/lib/journal";
import { prisma } from "@/lib/prisma/prisma";
import { createClient } from "@/lib/supabase/server";
import type { Accomplishment, Entry, Goal, UserPreferences } from "@/types/models";
import { Prisma } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";

type SyncDeletion = {
    id: string;
    deletedAt: string;
    updatedAt: string;
    type: "entry" | "goal" | "accomplishment";
};

type SyncProfile = {
    id: string;
    name: string | null;
    updatedAt: string;
    preferences: UserPreferences | null;
    preferencesUpdatedAt: string;
};

type SyncPayload = {
    goals: Goal[];
    entries: Entry[];
    profile: SyncProfile;
    deletions: SyncDeletion[];
    accomplishments: Accomplishment[];
};

const MAX_SYNC_RECORDS = 10000;

class SyncConflictError extends Error {}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

function fail(message: string): never {
    throw new Error(message);
}

function requireString(value: unknown, field: string): string {
    if (typeof value !== "string") fail(`Invalid ${field}: expected a string`);
    return value;
}

function requireNonEmptyString(value: unknown, field: string): string {
    const text = requireString(value, field);
    if (!text.trim()) fail(`Invalid ${field}: must not be empty`);
    return text;
}

function optionalString(value: unknown, field: string): string | undefined {
    if (value === undefined || value === null) return undefined;
    return requireString(value, field);
}

function requireDateString(value: unknown, field: string): string {
    if (typeof value !== "string" || !Number.isFinite(Date.parse(value))) fail(`Invalid ${field}: expected a date string`);
    return value;
}

function nullableDateString(value: unknown, field: string): string | null {
    if (value === undefined || value === null) return null;
    return requireDateString(value, field);
}

function parsePreferences(value: unknown, field: string): UserPreferences {
    if (!isRecord(value) || !isRecord(value.background)) fail(`Invalid ${field}: expected preferences`);
    const background = value.background;
    if (typeof background.autoCycle !== "boolean") fail(`Invalid ${field}.background.autoCycle`);
    const imageId = requireNonEmptyString(background.imageId, `${field}.background.imageId`);
    if (typeof background.intervalMs !== "number" || !Number.isFinite(background.intervalMs) || background.intervalMs <= 0) {
        fail(`Invalid ${field}.background.intervalMs`);
    }
    return {
        background: {
            autoCycle: background.autoCycle,
            imageId,
            intervalMs: background.intervalMs,
        },
    };
}

function parseList<T extends { id: string }>(value: unknown, field: string, parseItem: (item: unknown, index: number) => T): T[] {
    if (!Array.isArray(value)) fail(`Invalid ${field}: expected an array`);
    if (value.length > MAX_SYNC_RECORDS) fail(`Too many ${field} in sync payload`);
    const ids = new Set<string>();
    return value.map((item, index) => {
        const parsed = parseItem(item, index + 1);
        if (ids.has(parsed.id)) fail(`Duplicate id in ${field}: ${parsed.id}`);
        ids.add(parsed.id);
        return parsed;
    });
}

function parseGoal(value: unknown, index: number): Goal {
    const field = `goals[${index}]`;
    if (!isRecord(value)) fail(`Invalid ${field}: expected an object`);
    const targetDate = optionalString(value.targetDate, `${field}.targetDate`);
    return {
        id: requireNonEmptyString(value.id, `${field}.id`),
        userId: requireNonEmptyString(value.userId, `${field}.userId`),
        title: requireString(value.title, `${field}.title`),
        description: optionalString(value.description, `${field}.description`),
        targetDate: targetDate === undefined ? undefined : requireDateString(targetDate, `${field}.targetDate`),
        createdAt: requireDateString(value.createdAt, `${field}.createdAt`),
        updatedAt: requireDateString(value.updatedAt, `${field}.updatedAt`),
        deletedAt: nullableDateString(value.deletedAt, `${field}.deletedAt`),
        accomplishedAt: nullableDateString(value.accomplishedAt, `${field}.accomplishedAt`),
    };
}

function parseEntry(value: unknown, index: number): Entry {
    const field = `entries[${index}]`;
    if (!isRecord(value)) fail(`Invalid ${field}: expected an object`);
    return {
        id: requireNonEmptyString(value.id, `${field}.id`),
        userId: requireNonEmptyString(value.userId, `${field}.userId`),
        title: optionalString(value.title, `${field}.title`),
        content: requireString(value.content, `${field}.content`),
        createdAt: requireDateString(value.createdAt, `${field}.createdAt`),
        updatedAt: requireDateString(value.updatedAt, `${field}.updatedAt`),
        deletedAt: nullableDateString(value.deletedAt, `${field}.deletedAt`),
    };
}

function parseAccomplishment(value: unknown, index: number): Accomplishment {
    const field = `accomplishments[${index}]`;
    if (!isRecord(value)) fail(`Invalid ${field}: expected an object`);
    return {
        id: requireNonEmptyString(value.id, `${field}.id`),
        userId: requireNonEmptyString(value.userId, `${field}.userId`),
        goalId: requireNonEmptyString(value.goalId, `${field}.goalId`),
        title: requireString(value.title, `${field}.title`),
        description: optionalString(value.description, `${field}.description`),
        createdAt: requireDateString(value.createdAt, `${field}.createdAt`),
        updatedAt: requireDateString(value.updatedAt, `${field}.updatedAt`),
        deletedAt: nullableDateString(value.deletedAt, `${field}.deletedAt`),
    };
}

function parseDeletion(value: unknown, index: number): SyncDeletion {
    const field = `deletions[${index}]`;
    if (!isRecord(value)) fail(`Invalid ${field}: expected an object`);
    const type = requireString(value.type, `${field}.type`);
    if (type !== "entry" && type !== "goal" && type !== "accomplishment") fail(`Invalid ${field}.type`);
    return {
        type,
        id: requireNonEmptyString(value.id, `${field}.id`),
        deletedAt: requireDateString(value.deletedAt, `${field}.deletedAt`),
        updatedAt: requireDateString(value.updatedAt, `${field}.updatedAt`),
    };
}

function parseProfile(value: unknown): SyncProfile {
    if (!isRecord(value)) fail("Invalid profile");
    const id = typeof value.id === "string" && value.id ? value.id : "profile";
    const updatedAt = requireDateString(value.updatedAt, "profile.updatedAt");
    const name = value.name === null || value.name === undefined ? null : (cleanProfileName(requireString(value.name, "profile.name")) ?? null);
    const preferences = value.preferences === null || value.preferences === undefined ? null : parsePreferences(value.preferences, "profile.preferences");
    const preferencesUpdatedAt = value.preferencesUpdatedAt === null || value.preferencesUpdatedAt === undefined ? updatedAt : requireDateString(value.preferencesUpdatedAt, "profile.preferencesUpdatedAt");
    return { id, name, updatedAt, preferences, preferencesUpdatedAt };
}

function parsePayload(value: unknown): SyncPayload {
    if (!isRecord(value)) fail("Invalid sync payload");
    return {
        profile: parseProfile(value.profile),
        entries: parseList(value.entries, "entries", parseEntry),
        goals: parseList(value.goals, "goals", parseGoal),
        accomplishments: parseList(value.accomplishments, "accomplishments", parseAccomplishment),
        deletions: value.deletions === undefined ? [] : parseList(value.deletions, "deletions", parseDeletion),
    };
}

function metadataName(user: { user_metadata?: Record<string, unknown> }): string | undefined {
    const metadata = user.user_metadata;
    return cleanProfileName(metadata?.name) ?? cleanProfileName(metadata?.full_name);
}

function storedPreferences(value: unknown): UserPreferences | null {
    if (value === null || value === undefined) return null;
    try {
        return parsePreferences(value, "profile.preferences");
    } catch {
        return null;
    }
}

async function getSnapshot(userId: string, fallbackName?: string) {
    const [user, entries, goals, accomplishments, deletions] = await Promise.all([
        prisma.user.findUnique({ where: { id: userId } }),
        prisma.entry.findMany({ where: { userId } }),
        prisma.goal.findMany({ where: { userId } }),
        prisma.accomplishment.findMany({ where: { userId } }),
        prisma.deletion.findMany({ where: { userId } }),
    ]);

    const fallbackProfileName = cleanProfileName(fallbackName);
    const epoch = new Date(0).toISOString();
    const profile: SyncProfile = user
        ? {
              id: userId,
              name: cleanProfileName(user.name) ?? fallbackProfileName ?? null,
              updatedAt: user.updatedAt.toISOString(),
              preferences: storedPreferences(user.preferences),
              preferencesUpdatedAt: (user.preferencesUpdatedAt ?? user.updatedAt).toISOString(),
          }
        : { id: userId, name: fallbackProfileName ?? null, updatedAt: epoch, preferences: null, preferencesUpdatedAt: epoch };

    return { profile, entries, goals, accomplishments, deletions };
}

async function authenticatedUser() {
    const supabase = await createClient();
    const {
        data: { user },
        error,
    } = await supabase.auth.getUser();
    return error || !user ? null : user;
}

function ownerIdFromCookie(request: NextRequest) {
    const ownerId = request.cookies.get(JOURNAL_OWNER_COOKIE)?.value;
    return ownerId ? ownerId : undefined;
}

function belongsToAnotherAccount(request: NextRequest, userId: string) {
    const ownerId = ownerIdFromCookie(request);
    return ownerId !== undefined && ownerId !== userId;
}

function withNoStore(response: NextResponse) {
    response.headers.set("Cache-Control", "private, no-store, max-age=0");
    response.headers.set("Pragma", "no-cache");
    return response;
}

function ownerCookieOptions() {
    return {
        httpOnly: true,
        sameSite: "lax" as const,
        secure: process.env.NODE_ENV === "production",
        path: "/",
    };
}

function bindOwnerCookie(response: NextResponse, request: NextRequest, userId: string) {
    if (!ownerIdFromCookie(request)) {
        response.cookies.set(JOURNAL_OWNER_COOKIE, userId, {
            ...ownerCookieOptions(),
            maxAge: 60 * 60 * 24 * 365 * 10,
        });
    }
    return response;
}

function syncResponse(body: unknown, request: NextRequest, userId: string, init?: ResponseInit) {
    return bindOwnerCookie(withNoStore(NextResponse.json(body, init)), request, userId);
}

export async function GET(request: NextRequest) {
    const authUser = await authenticatedUser();
    if (!authUser) return withNoStore(NextResponse.json({ error: "Not signed in" }, { status: 401 }));
    if (belongsToAnotherAccount(request, authUser.id)) {
        return withNoStore(NextResponse.json({ code: "JOURNAL_ACCOUNT_MISMATCH", ownerId: ownerIdFromCookie(request) }, { status: 409 }));
    }

    const snapshot = await getSnapshot(authUser.id, metadataName(authUser));
    return syncResponse(snapshot, request, authUser.id);
}

export async function PUT(request: NextRequest) {
    const authUser = await authenticatedUser();
    if (!authUser) return withNoStore(NextResponse.json({ error: "Not signed in" }, { status: 401 }));
    if (belongsToAnotherAccount(request, authUser.id)) {
        return withNoStore(NextResponse.json({ code: "JOURNAL_ACCOUNT_MISMATCH", ownerId: ownerIdFromCookie(request) }, { status: 409 }));
    }

    let payload: SyncPayload;
    try {
        payload = parsePayload(await request.json());
    } catch (error) {
        return withNoStore(NextResponse.json({ error: error instanceof Error ? error.message : "Invalid sync payload" }, { status: 400 }));
    }

    const fallbackName = metadataName(authUser);

    try {
        await prisma.$transaction(async (tx) => {
            const incomingProfileAt = new Date(payload.profile.updatedAt);
            const incomingPreferencesAt = new Date(payload.profile.preferencesUpdatedAt);
            const incomingPreferences = payload.profile.preferences;
            const existingUser = await tx.user.findUnique({ where: { id: authUser.id } });

            if (!existingUser) {
                await tx.user.create({
                    data: {
                        id: authUser.id,
                        name: payload.profile.name ?? fallbackName ?? null,
                        updatedAt: incomingProfileAt,
                        preferences: incomingPreferences === null ? Prisma.DbNull : (incomingPreferences as unknown as Prisma.InputJsonValue),
                        preferencesUpdatedAt: incomingPreferencesAt,
                    },
                });
            } else {
                const profileWins = incomingProfileAt > existingUser.updatedAt;
                const existingName = cleanProfileName(existingUser.name) ?? null;
                const nextName = profileWins ? (payload.profile.name ?? existingName ?? fallbackName ?? null) : (existingName ?? payload.profile.name ?? fallbackName ?? null);
                const existingPreferencesAt = existingUser.preferencesUpdatedAt ?? existingUser.updatedAt;
                const preferencesWin = incomingPreferences !== null && (existingUser.preferences === null || incomingPreferencesAt > existingPreferencesAt);
                const update: Prisma.UserUpdateInput = {
                    updatedAt: profileWins ? incomingProfileAt : existingUser.updatedAt,
                };
                let changed = false;

                if (nextName !== existingUser.name) {
                    update.name = nextName;
                    changed = true;
                }
                if (preferencesWin) {
                    update.preferences = incomingPreferences as unknown as Prisma.InputJsonValue;
                    update.preferencesUpdatedAt = incomingPreferencesAt;
                    changed = true;
                }

                if (changed || profileWins) {
                    await tx.user.update({ where: { id: authUser.id }, data: update });
                }
            }

            const cloudGoals = await tx.goal.findMany({ where: { userId: authUser.id } });
            const goalsById = new Map(cloudGoals.map((goal) => [goal.id, goal]));
            for (const goal of payload.goals) {
                const updatedAt = new Date(goal.updatedAt);
                const existing = goalsById.get(goal.id) ?? (await tx.goal.findUnique({ where: { id: goal.id } }));
                if (existing && existing.userId !== authUser.id) throw new SyncConflictError("Sync record belongs to another account");
                if (existing && updatedAt <= existing.updatedAt) continue;
                const data = {
                    updatedAt,
                    title: goal.title,
                    description: goal.description ?? null,
                    targetDate: goal.targetDate ? new Date(goal.targetDate) : null,
                    deletedAt: goal.deletedAt ? new Date(goal.deletedAt) : null,
                    accomplishedAt: goal.accomplishedAt ? new Date(goal.accomplishedAt) : null,
                };
                await tx.goal.upsert({
                    where: { id: goal.id },
                    create: {
                        ...data,
                        id: goal.id,
                        userId: authUser.id,
                        createdAt: new Date(goal.createdAt),
                    },
                    update: data,
                });
            }

            const cloudEntries = await tx.entry.findMany({ where: { userId: authUser.id } });
            const entriesById = new Map(cloudEntries.map((entry) => [entry.id, entry]));
            for (const entry of payload.entries) {
                const updatedAt = new Date(entry.updatedAt);
                const existing = entriesById.get(entry.id) ?? (await tx.entry.findUnique({ where: { id: entry.id } }));
                if (existing && existing.userId !== authUser.id) throw new SyncConflictError("Sync record belongs to another account");
                if (existing && updatedAt <= existing.updatedAt) continue;
                const data = {
                    updatedAt,
                    title: entry.title ?? null,
                    content: entry.content,
                    deletedAt: entry.deletedAt ? new Date(entry.deletedAt) : null,
                };
                await tx.entry.upsert({
                    where: { id: entry.id },
                    create: {
                        ...data,
                        id: entry.id,
                        userId: authUser.id,
                        createdAt: new Date(entry.createdAt),
                    },
                    update: data,
                });
            }

            const cloudAccomplishments = await tx.accomplishment.findMany({ where: { userId: authUser.id } });
            const accomplishmentsById = new Map(cloudAccomplishments.map((item) => [item.id, item]));
            for (const item of payload.accomplishments) {
                const updatedAt = new Date(item.updatedAt);
                const existing = accomplishmentsById.get(item.id) ?? (await tx.accomplishment.findUnique({ where: { id: item.id } }));
                if (existing && existing.userId !== authUser.id) throw new SyncConflictError("Sync record belongs to another account");
                if (existing && updatedAt <= existing.updatedAt) continue;
                const data = {
                    updatedAt,
                    title: item.title,
                    goalId: item.goalId,
                    description: item.description ?? null,
                    deletedAt: item.deletedAt ? new Date(item.deletedAt) : null,
                };
                await tx.accomplishment.upsert({
                    where: { id: item.id },
                    create: {
                        ...data,
                        id: item.id,
                        userId: authUser.id,
                        createdAt: new Date(item.createdAt),
                    },
                    update: data,
                });
            }

            for (const deletion of payload.deletions) {
                const existingDeletion = await tx.deletion.findUnique({ where: { id: deletion.id } });
                if (existingDeletion && existingDeletion.userId !== authUser.id) throw new SyncConflictError("Sync record belongs to another account");
                if (existingDeletion && existingDeletion.type !== deletion.type) throw new SyncConflictError("Sync deletion conflicts with an existing tombstone");

                // A tombstone is final: remove any cloud copy even if a stale client also sent the record.
                if (deletion.type === "entry") {
                    const record = await tx.entry.findUnique({ where: { id: deletion.id } });
                    if (record && record.userId !== authUser.id) throw new SyncConflictError("Sync record belongs to another account");
                    if (record) await tx.entry.delete({ where: { id: deletion.id } });
                } else if (deletion.type === "goal") {
                    const record = await tx.goal.findUnique({ where: { id: deletion.id } });
                    if (record && record.userId !== authUser.id) throw new SyncConflictError("Sync record belongs to another account");
                    if (record) await tx.goal.delete({ where: { id: deletion.id } }); // cascades accomplishments
                } else {
                    const record = await tx.accomplishment.findUnique({ where: { id: deletion.id } });
                    if (record && record.userId !== authUser.id) throw new SyncConflictError("Sync record belongs to another account");
                    if (record) await tx.accomplishment.delete({ where: { id: deletion.id } });
                }

                if (!existingDeletion || existingDeletion.updatedAt < new Date(deletion.updatedAt)) {
                    await tx.deletion.upsert({
                        where: { id: deletion.id },
                        create: {
                            id: deletion.id,
                            userId: authUser.id,
                            type: deletion.type,
                            deletedAt: new Date(deletion.deletedAt),
                            updatedAt: new Date(deletion.updatedAt),
                        },
                        update: {
                            type: deletion.type,
                            deletedAt: new Date(deletion.deletedAt),
                            updatedAt: new Date(deletion.updatedAt),
                        },
                    });
                }
            }
        });
    } catch (error) {
        if (error instanceof SyncConflictError) {
            return withNoStore(NextResponse.json({ code: "SYNC_RECORD_CONFLICT", error: error.message }, { status: 409 }));
        }
        console.error("Journal cloud sync failed:", error);
        return withNoStore(NextResponse.json({ error: "Could not sync journal data" }, { status: 500 }));
    }

    return syncResponse(await getSnapshot(authUser.id, fallbackName), request, authUser.id);
}

export async function DELETE() {
    // The mismatch flow signs the user out before they choose to unlink this device.
    const response = withNoStore(new NextResponse(null, { status: 204 }));
    response.cookies.set(JOURNAL_OWNER_COOKIE, "", {
        ...ownerCookieOptions(),
        maxAge: 0,
        expires: new Date(0),
    });
    return response;
}
