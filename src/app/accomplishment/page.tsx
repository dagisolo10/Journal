"use client";

import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogMedia, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { dexie } from "@/lib/dexie/dexie";
import { Accomplishment } from "@/types/models";
import { cn } from "cn";
import { useLiveQuery } from "dexie-react-hooks";
import { Edit2, Trash2 } from "lucide-react";
import { SubmitEvent, useState } from "react";
import { v4 as uuidv4 } from "uuid";

type AccomplishmentPayload = {
    goalId: string;
    title: string;
    description: string;
};

const DEFAULT_PAYLOAD: AccomplishmentPayload = {
    title: "",
    goalId: "",
    description: "",
};

export default function AccomplishmentPage() {
    const [showDeleted, setShowDeleted] = useState(false);

    const [payload, setPayload] = useState<AccomplishmentPayload>(DEFAULT_PAYLOAD);
    const [accomplishmentToUpdate, setAccomplishmentToUpdate] = useState<Accomplishment | null>(null);
    const [accomplishmentToDelete, setAccomplishmentToDelete] = useState<Accomplishment | null>(null);

    const accomplishments = useLiveQuery(() => dexie.accomplishment.toArray()) || [];

    const goals = useLiveQuery(() => dexie.goal.toArray()) || [];

    const filteredAccomplishments = accomplishments.filter(({ deletedAt }) => (showDeleted ? true : !deletedAt)).sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

    const goalMap = new Map(goals.map((goal) => [goal.id, goal]));

    async function submitAccomplishment(e: SubmitEvent<HTMLFormElement>) {
        e.preventDefault();

        const now = new Date().toISOString();

        if (accomplishmentToUpdate) {
            await dexie.accomplishment.update(accomplishmentToUpdate.id, {
                goalId: payload.goalId,
                title: payload.title,
                description: payload.description || undefined,
                updatedAt: now,
            });

            setAccomplishmentToUpdate(null);
        } else {
            await dexie.accomplishment.add({
                id: uuidv4(),
                userId: uuidv4(),
                createdAt: now,
                updatedAt: now,
                deletedAt: null,
                title: payload.title,
                goalId: payload.goalId,
                description: payload.description || undefined,
            });
        }

        setPayload(DEFAULT_PAYLOAD);
    }

    function selectAccomplishmentToEdit(accomplishment: Accomplishment) {
        setAccomplishmentToUpdate(accomplishment);

        setPayload({
            title: accomplishment.title,
            goalId: accomplishment.goalId,
            description: accomplishment.description || "",
        });
    }

    async function deleteAccomplishment() {
        if (!accomplishmentToDelete) return;

        await dexie.accomplishment.update(accomplishmentToDelete.id, { deletedAt: new Date().toISOString() });

        setAccomplishmentToDelete(null);
    }

    async function deleteAccomplishments() {
        const now = new Date().toISOString();

        await dexie.accomplishment.bulkUpdate(accomplishments.filter(({ deletedAt }) => !deletedAt).map(({ id }) => ({ key: id, changes: { deletedAt: now } })));
    }

    function cancelEdit() {
        setAccomplishmentToUpdate(null);
        setPayload(DEFAULT_PAYLOAD);
    }

    return (
        <div className="page mx-auto flex max-w-4xl flex-col gap-4">
            <form onSubmit={submitAccomplishment} className="space-y-4">
                <div className="space-y-4">
                    <Select value={payload.goalId} items={goals.map(({ id, title }) => ({ label: title, value: id }))} onValueChange={(value) => typeof value === "string" && setPayload((c) => ({ ...c, goalId: value }))}>
                        <SelectTrigger className="w-full">
                            <SelectValue placeholder="Select a goal..." />
                        </SelectTrigger>

                        <SelectContent alignItemWithTrigger={false}>
                            <SelectGroup>
                                {goals.map((goal) => (
                                    <SelectItem key={goal.id} value={goal.id} className={"pr-2"} disabled={!!goal.deletedAt}>
                                        <div className="flex w-full items-center justify-between">
                                            <p>{goal.title}</p>
                                            {goal.deletedAt && <p className="text-muted-foreground">(Deleted)</p>}
                                        </div>
                                    </SelectItem>
                                ))}
                            </SelectGroup>
                        </SelectContent>
                    </Select>

                    <Input value={payload.title} onChange={(e) => setPayload((c) => ({ ...c, title: e.target.value }))} placeholder="Enter accomplishment title..." required />
                    <Textarea className="min-h-24" value={payload.description} onChange={(e) => setPayload((c) => ({ ...c, description: e.target.value }))} placeholder="Describe your accomplishment..." />
                </div>

                <div className="flex items-center gap-4">
                    <Button type="submit" className="flex-1" disabled={!payload.title.trim() || !payload.goalId}>
                        {accomplishmentToUpdate ? "Update" : "Add"} accomplishment
                    </Button>

                    {accomplishmentToUpdate && (
                        <Button type="button" variant="outline" onClick={cancelEdit}>
                            Cancel
                        </Button>
                    )}

                    <Button type="button" className="flex-1" variant="destructive" onClick={deleteAccomplishments}>
                        Delete all
                    </Button>

                    <div className="flex items-center gap-2">
                        <Checkbox id="show-deleted" checked={showDeleted} onCheckedChange={(checked) => setShowDeleted(checked === true)} />
                        <Label htmlFor="show-deleted">Show deleted entries</Label>
                    </div>
                </div>
            </form>

            <div className="space-y-4">
                {filteredAccomplishments.map((accomplishment, i) => {
                    const goal = goalMap.get(accomplishment.goalId);

                    return (
                        <div key={accomplishment.id} className={cn(accomplishment.deletedAt && "opacity-50", "group/accomplishment relative rounded-md border p-2")}>
                            <p className="font-medium">
                                <span className="text-muted-foreground">{(i + 1).toString().padStart(2, "0")}. </span>
                                {accomplishment.title}
                            </p>

                            <p className="text-muted-foreground text-xs">Goal: {goal?.title || "Unknown goal"}</p>

                            <span className="text-muted-foreground text-xs">- {accomplishment.description || "No description"}</span>

                            <div className={cn(accomplishment.deletedAt ? "hidden" : "bg-background/10 absolute top-0 -right-10 flex h-full flex-col items-center justify-between")}>
                                <Button onClick={() => selectAccomplishmentToEdit(accomplishment)} variant="ghost" size="icon-xs">
                                    <Edit2 className="size-4" />
                                </Button>

                                <Button onClick={() => setAccomplishmentToDelete(accomplishment)} variant="ghost" size="icon-xs">
                                    <Trash2 className="text-destructive size-4" />
                                </Button>
                            </div>

                            {accomplishment.deletedAt && <div className="bg-background/10 text-destructive absolute top-0 left-0 flex size-full items-center justify-center rounded-md font-bold backdrop-blur-xs">Deleted</div>}
                        </div>
                    );
                })}
            </div>

            {accomplishmentToDelete && (
                <AlertDialog open={!!accomplishmentToDelete} onOpenChange={(open) => !open && setAccomplishmentToDelete(null)}>
                    <AlertDialogContent size="sm">
                        <AlertDialogHeader>
                            <AlertDialogMedia className="bg-destructive/10 text-destructive">
                                <Trash2 />
                            </AlertDialogMedia>
                            <AlertDialogTitle>Delete accomplishment?</AlertDialogTitle>
                            <AlertDialogDescription>
                                This will mark your accomplishment &apos;<span className="font-bold">{accomplishmentToDelete.title}</span>&apos; as deleted.
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction variant="destructive" onClick={deleteAccomplishment}>
                                Continue
                            </AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            )}
        </div>
    );
}
