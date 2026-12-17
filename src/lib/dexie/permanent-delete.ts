"use client";

import { dexie } from "@/lib/dexie/dexie";
import { DeletionRecordType } from "@/types/models";

export async function permanentlyDeleteRecord(type: DeletionRecordType, id: string) {
    const now = new Date().toISOString();

    await dexie.transaction("rw", [dexie.entry, dexie.goal, dexie.accomplishment, dexie.deletion], async () => {
        if (type === "entry") {
            await dexie.entry.delete(id);
            await dexie.deletion.put({ id, type, deletedAt: now, updatedAt: now });
            return;
        }

        if (type === "accomplishment") {
            await dexie.accomplishment.delete(id);
            await dexie.deletion.put({ id, type, deletedAt: now, updatedAt: now });
            return;
        }

        const accomplishments = await dexie.accomplishment.where("goalId").equals(id).toArray();
        await dexie.goal.delete(id);
        await dexie.accomplishment.where("goalId").equals(id).delete();
        await dexie.deletion.bulkPut([{ id, type, deletedAt: now, updatedAt: now }, ...accomplishments.map((item) => ({ id: item.id, type: "accomplishment" as const, deletedAt: now, updatedAt: now }))]);
    });
}
