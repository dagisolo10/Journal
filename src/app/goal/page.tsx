"use client";

import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogMedia, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { dexie } from "@/lib/dexie/dexie";
import { Goal, GoalPayload } from "@/types/models";
import { cn } from "cn";
import { useLiveQuery } from "dexie-react-hooks";
import { Edit2, Trash2 } from "lucide-react";
import { SubmitEvent, useState } from "react";
import { v4 as uuidv4 } from "uuid";

const DEFAULT_GOAL: GoalPayload = { title: "", description: "" };

export default function GoalPage() {
    const [showDeleted, setShowDeleted] = useState(false);
    const [goalToUpdate, setGoalToUpdate] = useState<Goal | null>(null);
    const [goalToDelete, setGoalToDelete] = useState<Goal | null>(null);
    const [goalPayload, setGoalPayload] = useState<GoalPayload>(DEFAULT_GOAL);

    const goals = (useLiveQuery(() => dexie.goal.toArray()) || []).sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

    const filteredGoals = goals.filter(({ deletedAt }) => (showDeleted ? true : !deletedAt));

    async function submitGoal(e: SubmitEvent<HTMLFormElement>) {
        e.preventDefault();

        if (goalToUpdate) {
            await dexie.goal.update(goalToUpdate.id, {
                ...goalToUpdate,
                title: goalPayload.title,
                description: goalPayload.description || undefined,
            });
            setGoalToUpdate(null);
        } else {
            await dexie.goal.add({
                id: uuidv4(),
                userId: uuidv4(),
                deletedAt: null,
                accomplishedAt: null,
                targetDate: undefined,
                title: goalPayload.title,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
                description: goalPayload.description || undefined,
            });
        }

        setGoalPayload(DEFAULT_GOAL);
    }

    async function deleteGoals() {
        const goals = await dexie.goal.toArray();

        await dexie.goal.bulkUpdate(
            goals.map(({ id }) => ({
                key: id,
                changes: { deletedAt: new Date().toISOString() },
            })),
        );
    }

    function selectGoalToEdit(goal: Goal) {
        setGoalToUpdate((curr) => (curr ? null : goal));
        setGoalPayload((curr) => (curr.title ? DEFAULT_GOAL : { ...goal }));
    }

    async function deleteGoal() {
        if (!goalToDelete) return;

        await dexie.goal.update(goalToDelete.id, { deletedAt: new Date().toISOString() });

        setGoalToDelete(null);
    }

    return (
        <div className="page mx-auto flex max-w-4xl flex-col gap-4">
            <form onSubmit={submitGoal} className="space-y-4">
                <div className="space-y-2">
                    <Input value={goalPayload.title} onChange={(e) => setGoalPayload((c) => ({ ...c, title: e.target.value }))} placeholder="Enter goal title..." />
                    <Textarea className="min-h-24" value={goalPayload.description} onChange={(e) => setGoalPayload((c) => ({ ...c, description: e.target.value }))} placeholder="Enter goal description..." />
                </div>

                <div className="flex items-center gap-4">
                    <Button type="submit" className="flex-1" disabled={!goalPayload.title}>
                        {goalToUpdate ? "Update" : "Add"} goal
                    </Button>
                    <Button type="button" className="flex-1" onClick={deleteGoals}>
                        Delete all
                    </Button>

                    <div className="flex items-center gap-2">
                        <Checkbox id="show-deleted" checked={showDeleted} onCheckedChange={(checked) => setShowDeleted(checked === true)} />
                        <Label htmlFor="show-deleted">Show deleted entries</Label>
                    </div>
                </div>
            </form>

            <div className="space-y-4">
                {filteredGoals.map((goal, i) => (
                    <div key={goal.id} className={cn(goal.deletedAt && "opacity-50", "group/goal relative rounded-md border p-2")}>
                        <p className="font-medium">
                            <span className="text-muted-foreground">{(i + 1).toString().padStart(2, "0")}. </span>
                            {goal.title}
                        </p>
                        <span className="text-muted-foreground text-xs"> - {goal.description || "No description"}</span>

                        <div className={cn(goal.deletedAt ? "hidden" : "bg-background/10 absolute top-0 -right-10 flex h-full flex-col items-center justify-between")}>
                            <Button onClick={() => selectGoalToEdit(goal)} className="gap-2" variant={"ghost"} size={"icon-xs"}>
                                <Edit2 className="size-4" />
                            </Button>
                            <Button onClick={() => setGoalToDelete(goal)} className="gap-2" variant={"ghost"} size={"icon-xs"}>
                                <Trash2 className="text-destructive size-4" />
                            </Button>
                        </div>
                        {goal.deletedAt && <div className="bg-background/10 text-destructive absolute top-0 left-0 flex size-full items-center justify-center rounded-md font-bold backdrop-blur-xs">Deleted</div>}
                    </div>
                ))}
            </div>

            {goalToDelete && (
                <AlertDialog open={!!goalToDelete}>
                    <AlertDialogContent size="sm">
                        <AlertDialogHeader>
                            <AlertDialogMedia className="bg-destructive/10 text-destructive">
                                <Trash2 />
                            </AlertDialogMedia>
                            <AlertDialogTitle>Delete goal?</AlertDialogTitle>
                            <AlertDialogDescription>
                                This action cannot be undone. This will permanently delete your goal &apos;<span className="font-bold">{goalToDelete.title}</span>&apos;.
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel onClick={() => setGoalToDelete(null)}>Cancel</AlertDialogCancel>
                            <AlertDialogAction variant="destructive" onClick={deleteGoal}>
                                Continue
                            </AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            )}
        </div>
    );
}
