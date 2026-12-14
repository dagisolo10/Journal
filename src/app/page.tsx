"use client";

import { Button } from "@/components/ui/button";
import { dexie } from "@/lib/dexie/dexie";
import { useLiveQuery } from "dexie-react-hooks";
import { v4 as uuidv4 } from "uuid";

export default function Form() {
    const users = useLiveQuery(() => dexie.user.toArray()) || [];

    async function addUser() {
        await dexie.user.add({
            id: uuidv4(),
        });
    }

    async function deleteAll() {
        await dexie.user.clear();
    }

    return (
        <div className="page flex flex-col gap-8">
            <div className="flex items-center gap-4">
                <Button className="flex-1" onClick={addUser}>
                    Add user
                </Button>
                <Button className="flex-1" onClick={deleteAll}>
                    Delete all
                </Button>
            </div>

            <div className="space-y-1">
                {users.map((user, i) => (
                    <div key={user.id}>
                        <p className="font-medium">
                            <span className="text-muted-foreground text-xs">{(i + 1).toString().padStart(2, "0")}. </span>
                            {user.id}
                        </p>
                    </div>
                ))}
            </div>
        </div>
    );
}
