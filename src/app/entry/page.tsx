"use client";

import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogMedia, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { dexie } from "@/lib/dexie/dexie";
import { Entry } from "@/types/models";
import { cn } from "cn";
import { useLiveQuery } from "dexie-react-hooks";
import { Edit2, Trash2 } from "lucide-react";
import { SubmitEvent, useState } from "react";
import { v4 as uuidv4 } from "uuid";

type EntryPayload = {
    title: string;
    content: string;
};

const DEFAULT_PAYLOAD: EntryPayload = {
    title: "",
    content: "",
};

export default function EntryPage() {
    const [showDeleted, setShowDeleted] = useState(false);

    const [payload, setPayload] = useState<EntryPayload>(DEFAULT_PAYLOAD);
    const [entryToUpdate, setEntryToUpdate] = useState<Entry | null>(null);
    const [entryToDelete, setEntryToDelete] = useState<Entry | null>(null);

    const entries = useLiveQuery(() => dexie.entry.toArray()) || [];

    const filteredEntries = entries.filter(({ deletedAt }) => (showDeleted ? true : !deletedAt)).sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

    async function submitEntry(e: SubmitEvent<HTMLFormElement>) {
        e.preventDefault();

        const now = new Date().toISOString();

        if (entryToUpdate) {
            await dexie.entry.update(entryToUpdate.id, { updatedAt: now, content: payload.content, title: payload.title.trim() || undefined });

            setEntryToUpdate(null);
        } else {
            await dexie.entry.add({
                id: uuidv4(),
                userId: uuidv4(),
                createdAt: now,
                updatedAt: now,
                deletedAt: null,
                content: payload.content,
                title: payload.title.trim() || undefined,
            });
        }

        setPayload(DEFAULT_PAYLOAD);
    }

    function selectEntryToEdit(entry: Entry) {
        setEntryToUpdate(entry);

        setPayload({ title: entry.title || "", content: entry.content });
    }

    async function deleteEntry() {
        if (!entryToDelete) return;

        await dexie.entry.update(entryToDelete.id, { deletedAt: new Date().toISOString() });

        setEntryToDelete(null);

        if (entryToUpdate?.id === entryToDelete.id) {
            resetFields();
        }
    }

    async function deleteEntries() {
        const now = new Date().toISOString();

        await dexie.entry.bulkUpdate(entries.filter(({ deletedAt }) => !deletedAt).map(({ id }) => ({ key: id, changes: { deletedAt: now } })));

        resetFields();
    }

    function resetFields() {
        setEntryToUpdate(null);
        setPayload(DEFAULT_PAYLOAD);
    }

    return (
        <div className="page mx-auto flex max-w-4xl flex-col gap-4">
            <form onSubmit={submitEntry} className="space-y-4">
                <div className="space-y-4">
                    <Input value={payload.title} onChange={(e) => setPayload((c) => ({ ...c, title: e.target.value }))} placeholder="Enter entry title (optional)..." />

                    <Textarea className="min-h-24" value={payload.content} onChange={(e) => setPayload((c) => ({ ...c, content: e.target.value }))} placeholder="Write your thoughts..." required />
                </div>

                <div className="flex items-center gap-4">
                    <Button type="submit" className="flex-1" disabled={!payload.content.trim()}>
                        {entryToUpdate ? "Update" : "Add"} entry
                    </Button>

                    {entryToUpdate && (
                        <Button type="button" variant="outline" onClick={resetFields}>
                            Cancel
                        </Button>
                    )}

                    <Button type="button" className="flex-1" variant="destructive" onClick={deleteEntries}>
                        Delete all
                    </Button>

                    <div className="flex items-center gap-2">
                        <Checkbox id="show-deleted" checked={showDeleted} onCheckedChange={(checked) => setShowDeleted(checked === true)} />
                        <Label htmlFor="show-deleted">Show deleted entries</Label>
                    </div>
                </div>
            </form>

            <div className="space-y-4">
                {filteredEntries.map((entry, i) => (
                    <div key={entry.id} className={cn(entry.deletedAt && "opacity-50", "group/entry relative rounded-md border p-2")}>
                        <p className="font-medium">
                            <span className="text-muted-foreground">{(i + 1).toString().padStart(2, "0")}. </span>
                            {entry.title || "Untitled entry"}
                        </p>

                        <p className="text-muted-foreground text-xs">{new Date(entry.createdAt).toLocaleString()}</p>

                        <p className="mt-2 text-sm whitespace-pre-wrap">{entry.content}</p>

                        <div className={cn(entry.deletedAt ? "hidden" : "bg-background/10 absolute top-0 -right-10 flex h-full flex-col items-center justify-between")}>
                            <Button onClick={() => selectEntryToEdit(entry)} variant="ghost" size="icon-xs">
                                <Edit2 className="size-4" />
                            </Button>

                            <Button onClick={() => setEntryToDelete(entry)} variant="ghost" size="icon-xs">
                                <Trash2 className="text-destructive size-4" />
                            </Button>
                        </div>

                        {entry.deletedAt && <div className="bg-background/10 text-destructive absolute top-0 left-0 flex size-full items-center justify-center rounded-md font-bold backdrop-blur-xs">Deleted</div>}
                    </div>
                ))}
            </div>

            {entryToDelete && (
                <AlertDialog open={!!entryToDelete} onOpenChange={(open) => !open && setEntryToDelete(null)}>
                    <AlertDialogContent size="sm">
                        <AlertDialogHeader>
                            <AlertDialogMedia className="bg-destructive/10 text-destructive">
                                <Trash2 />
                            </AlertDialogMedia>
                            <AlertDialogTitle>Delete entry?</AlertDialogTitle>
                            <AlertDialogDescription>
                                This will mark your entry &apos;
                                <span className="font-bold">{entryToDelete.title || "Untitled entry"}</span>
                                &apos; as deleted.
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction variant="destructive" onClick={deleteEntry}>
                                Continue
                            </AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            )}
        </div>
    );
}
