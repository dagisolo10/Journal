export const JOURNAL_USER_ID = "journal-user";
export const JOURNAL_SYNC_OWNER_KEY = "journal:sync-owner-v1";
export const JOURNAL_RESET_PENDING_KEY = "journal:reset-pending-v1";
export const JOURNAL_START_TOUR_EVENT = "journal:start-tour";
export const JOURNAL_TOUR_ACTION_EVENT = "journal:tour-action";
export const JOURNAL_SYNC_OWNER_EVENT = "journal:sync-owner-changed";
export const JOURNAL_OWNER_COOKIE = "journal_owner";
export const JOURNAL_PLACEHOLDER_NAME = "You";

export function cleanProfileName(value: unknown): string | undefined {
    if (typeof value !== "string") return undefined;
    const trimmed = value.trim();
    if (!trimmed || trimmed === JOURNAL_PLACEHOLDER_NAME) return undefined;
    return trimmed;
}
