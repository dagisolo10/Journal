"use client";

import { Button } from "@/components/ui/button";
import { dexie } from "@/lib/dexie/dexie";
import { faker } from "@faker-js/faker";
import { useLiveQuery } from "dexie-react-hooks";
import { ulid } from "ulid";

export default function Form() {
    const users = useLiveQuery(() => dexie.user.toArray()) || [];

    async function addUser() {
        await dexie.user.add({
            id: ulid(),
            username: faker.internet.username(),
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
                            <span className="text-muted-foreground">{(i + 1).toString().padStart(2, "0")}. </span>
                            {user.username}
                            <span className="text-muted-foreground text-xs"> ({user.id})</span>
                        </p>
                    </div>
                ))}
            </div>
        </div>
    );
}
