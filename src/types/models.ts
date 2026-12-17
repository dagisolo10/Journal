interface BackgroundPreferences {
    autoCycle: boolean;
    imageId: string;
    intervalMs: number;
}

export interface UserPreferences {
    background: BackgroundPreferences;
}

export type UserPreferencesPatch = {
    background?: Partial<BackgroundPreferences>;
};

export interface User {
    id: string;
    name?: string;
    updatedAt: string;
    cloudUserId?: string;
    preferences?: UserPreferences;
    preferencesUpdatedAt?: string;
}

export interface Goal {
    id: string;
    title: string;
    userId: string;
    createdAt: string;
    updatedAt: string;
    targetDate?: string;
    description?: string;
    deletedAt: string | null;
    accomplishedAt: string | null;
}

export type GoalPayload = Pick<Goal, "title" | "description">;

export interface Accomplishment {
    id: string;
    title: string;
    userId: string;
    goalId: string;
    createdAt: string;
    updatedAt: string;
    description?: string;
    deletedAt: string | null;
}

export interface Entry {
    id: string;
    title?: string;
    userId: string;
    content: string;
    createdAt: string;
    updatedAt: string;
    deletedAt: string | null;
}

export type DeletionRecordType = "entry" | "goal" | "accomplishment";

export interface DeletionRecord {
    id: string;
    deletedAt: string;
    updatedAt: string;
    type: DeletionRecordType;
}
