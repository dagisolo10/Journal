import type { Accomplishment, Entry, Goal, User } from "@/types/models";

export const BACKUP_VERSION = 1;

export interface JournalBackup {
    // Older test backups omitted these; imports still accept them.
    version?: number;
    exportedAt?: string;
    data: {
        users: User[];
        goals: Goal[];
        entries: Entry[];
        accomplishments: Accomplishment[];
        deletions?: { id: string; type: "entry" | "goal" | "accomplishment"; deletedAt: string; updatedAt: string }[];
    };
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function isDateString(value: unknown): value is string {
    return typeof value === "string" && Number.isFinite(Date.parse(value));
}

function isNullableDateString(value: unknown): value is string | null {
    return value === null || isDateString(value);
}

function isOptionalString(value: unknown): value is string | undefined {
    return value === undefined || typeof value === "string";
}

function isRequiredString(value: unknown): value is string {
    return typeof value === "string" && value.length > 0;
}

function isArrayOf<T>(value: unknown, check: (item: unknown) => item is T): value is T[] {
    return Array.isArray(value) && value.every(check);
}

function isBackgroundPreferences(value: unknown): boolean {
    return isRecord(value) && typeof value.autoCycle === "boolean" && isRequiredString(value.imageId) && typeof value.intervalMs === "number" && Number.isFinite(value.intervalMs) && value.intervalMs > 0;
}

function isUserPreferences(value: unknown): boolean {
    return isRecord(value) && isBackgroundPreferences(value.background);
}

function isUser(value: unknown): value is User {
    return (
        isRecord(value) &&
        isRequiredString(value.id) &&
        isDateString(value.updatedAt) &&
        isOptionalString(value.name) &&
        isOptionalString(value.cloudUserId) &&
        (value.preferences === undefined || isUserPreferences(value.preferences)) &&
        (value.preferencesUpdatedAt === undefined || isDateString(value.preferencesUpdatedAt))
    );
}

function isGoal(value: unknown): value is Goal {
    return (
        isRecord(value) &&
        isRequiredString(value.id) &&
        isRequiredString(value.userId) &&
        typeof value.title === "string" &&
        isDateString(value.createdAt) &&
        isDateString(value.updatedAt) &&
        isNullableDateString(value.deletedAt) &&
        isNullableDateString(value.accomplishedAt) &&
        isOptionalString(value.targetDate) &&
        isOptionalString(value.description)
    );
}

function isEntry(value: unknown): value is Entry {
    return (
        isRecord(value) &&
        isRequiredString(value.id) &&
        isRequiredString(value.userId) &&
        typeof value.content === "string" &&
        isDateString(value.createdAt) &&
        isDateString(value.updatedAt) &&
        isNullableDateString(value.deletedAt) &&
        isOptionalString(value.title)
    );
}

function isAccomplishment(value: unknown): value is Accomplishment {
    return (
        isRecord(value) &&
        isRequiredString(value.id) &&
        isRequiredString(value.userId) &&
        isRequiredString(value.goalId) &&
        typeof value.title === "string" &&
        isDateString(value.createdAt) &&
        isDateString(value.updatedAt) &&
        isNullableDateString(value.deletedAt) &&
        isOptionalString(value.description)
    );
}

function isDeletion(value: unknown): value is { id: string; type: "entry" | "goal" | "accomplishment"; deletedAt: string; updatedAt: string } {
    return (
        isRecord(value) &&
        typeof value.id === "string" &&
        value.id.length > 0 &&
        (value.type === "entry" || value.type === "goal" || value.type === "accomplishment") &&
        isDateString(value.deletedAt) &&
        isDateString(value.updatedAt)
    );
}

export function isJournalBackup(value: unknown): value is JournalBackup {
    return (
        isRecord(value) &&
        (value.version === undefined || value.version === BACKUP_VERSION) &&
        (value.exportedAt === undefined || isDateString(value.exportedAt)) &&
        isRecord(value.data) &&
        isArrayOf(value.data.users, isUser) &&
        isArrayOf(value.data.goals, isGoal) &&
        isArrayOf(value.data.entries, isEntry) &&
        isArrayOf(value.data.accomplishments, isAccomplishment) &&
        (value.data.deletions === undefined || isArrayOf(value.data.deletions, isDeletion))
    );
}
