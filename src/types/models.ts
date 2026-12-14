export interface User {
    id: string;
    username: string;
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
