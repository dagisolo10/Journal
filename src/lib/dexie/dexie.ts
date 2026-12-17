import { Accomplishment, DeletionRecord, Entry, Goal, User } from "@/types/models";
import { Dexie, EntityTable } from "dexie";

type DexieEntities = Dexie & {
    user: EntityTable<User, "id">;
    goal: EntityTable<Goal, "id">;
    entry: EntityTable<Entry, "id">;
    deletion: EntityTable<DeletionRecord, "id">;
    accomplishment: EntityTable<Accomplishment, "id">;
};

export const dexie = new Dexie("journal_database") as DexieEntities;

dexie.version(1).stores({
    user: "id, name",
    entry: "id, title, userId, content, createdAt, updatedAt",
    accomplishment: "id, title, userId, goalId, createdAt, updatedAt, description",
    goal: "id, title, userId, createdAt, updatedAt, targetDate, description, accomplishedAt, deletedAt",
});

dexie.version(2).stores({
    user: "id, name",
    deletion: "id, type, updatedAt",
    entry: "id, title, userId, content, createdAt, updatedAt, deletedAt",
    accomplishment: "id, title, userId, goalId, createdAt, updatedAt, deletedAt",
    goal: "id, title, userId, createdAt, updatedAt, targetDate, description, accomplishedAt, deletedAt",
});
