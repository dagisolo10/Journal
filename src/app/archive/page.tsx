"use client";

import EmptyState from "@/components/empty-state";
import PageIntro from "@/components/page-intro";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogMedia, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { useCurrentUser } from "@/hooks/custom/use-current-user";
import { dexie } from "@/lib/dexie/dexie";
import { permanentlyDeleteRecord } from "@/lib/dexie/permanent-delete";
import { withToast } from "@/lib/feedback";
import type { Accomplishment, Entry, Goal } from "@/types/models";
import { format } from "date-fns";
import { useLiveQuery } from "dexie-react-hooks";
import { ArchiveRestore, BookOpenText, Flag, RotateCcw, Sparkles, Trash2 } from "lucide-react";
import { useState } from "react";

type RecordType = "entry" | "goal" | "accomplishment";
type ArchiveItem = { type: RecordType; id: string; title: string; deletedAt: string; detail?: string };

function ArchiveSection({
    title,
    items,
    empty,
    onDelete,
    onRestore,
    icon: Icon,
}: {
    title: string;
    empty: string;
    items: ArchiveItem[];
    icon: typeof BookOpenText;
    onDelete: (item: ArchiveItem) => void;
    onRestore: (item: ArchiveItem) => void;
}) {
    return (
        <section className="panel animate-enter-delayed overflow-hidden p-5 sm:p-8">
            <div className="mb-5 flex items-center gap-3">
                <span className="border-paper/15 bg-paper/10 flex size-9 shrink-0 items-center justify-center rounded-full border">
                    <Icon className="size-4" />
                </span>
                <div>
                    <h2 className="font-britney-bold text-xl">{title}</h2>
                    <p className="text-paper-muted mt-1 text-xs">{items.length} archived</p>
                </div>
            </div>
            {items.length === 0 ? (
                <EmptyState className="py-8!" icon={<ArchiveRestore className="size-5" />} title={empty} description="Archived records will appear here." />
            ) : (
                <ul className="space-y-3">
                    {items.map((item) => (
                        <li key={`${item.type}-${item.id}`} className="border-paper/10 flex flex-col gap-3 border-t pt-4 first:border-0 first:pt-0 sm:flex-row sm:items-start sm:justify-between">
                            <div className="min-w-0 flex-1">
                                <p className="font-britney-bold text-lg leading-snug">{item.title}</p>
                                {item.detail && <p className="text-paper-muted mt-1 line-clamp-2 text-sm leading-relaxed">{item.detail}</p>}
                                <p className="text-paper-muted mt-2 text-[10px] tracking-[0.14em] uppercase">Archived {format(new Date(item.deletedAt), "MMM d, yyyy 'at' h:mm a")}</p>
                            </div>
                            <div className="flex shrink-0 items-center gap-2">
                                <Button type="button" variant="outline" size="sm" className="rounded-full" onClick={() => onRestore(item)}>
                                    <RotateCcw className="size-3.5" />
                                    Restore
                                </Button>
                                <Button type="button" variant="destructive" size="sm" className="rounded-full" onClick={() => onDelete(item)}>
                                    <Trash2 className="size-3.5" />
                                    Delete
                                </Button>
                            </div>
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}

function labelFor(type: RecordType) {
    if (type === "entry") return "entry";
    if (type === "goal") return "goal";
    return "milestone";
}

export default function ArchivePage() {
    const { currentUser } = useCurrentUser();
    const entries = useLiveQuery(() => dexie.entry.toArray());
    const goals = useLiveQuery(() => dexie.goal.toArray());
    const accomplishments = useLiveQuery(() => dexie.accomplishment.toArray());
    const [pendingDelete, setPendingDelete] = useState<ArchiveItem | null>(null);

    const ownGoals = (goals || []).filter((g) => g.userId === currentUser?.id);
    const goalMap = new Map(ownGoals.map((g) => [g.id, g.title]));
    const isLoading = !currentUser || entries === undefined || goals === undefined || accomplishments === undefined;

    const archivedEntries: ArchiveItem[] = (entries || [])
        .filter((entry): entry is Entry & { deletedAt: string } => entry.userId === currentUser?.id && !!entry.deletedAt)
        .sort((a, b) => Date.parse(b.deletedAt) - Date.parse(a.deletedAt))
        .map((entry) => ({ type: "entry", id: entry.id, title: entry.title || "Untitled entry", deletedAt: entry.deletedAt, detail: entry.content.slice(0, 120) }));

    const archivedGoals: ArchiveItem[] = ownGoals
        .filter((goal): goal is Goal & { deletedAt: string } => !!goal.deletedAt)
        .sort((a, b) => Date.parse(b.deletedAt) - Date.parse(a.deletedAt))
        .map((goal) => ({ type: "goal", id: goal.id, title: goal.title, deletedAt: goal.deletedAt, detail: goal.description }));

    const archivedAccomplishments: ArchiveItem[] = (accomplishments || [])
        .filter((item): item is Accomplishment & { deletedAt: string } => item.userId === currentUser?.id && !!item.deletedAt)
        .sort((a, b) => Date.parse(b.deletedAt) - Date.parse(a.deletedAt))
        .map((item) => ({ type: "accomplishment", id: item.id, title: item.title, deletedAt: item.deletedAt, detail: goalMap.get(item.goalId) ? `Goal: ${goalMap.get(item.goalId)}` : "Goal no longer available" }));

    async function restore(item: ArchiveItem) {
        await withToast(
            async () => {
                const now = new Date().toISOString();
                if (item.type === "entry") await dexie.entry.update(item.id, { deletedAt: null, updatedAt: now });
                if (item.type === "goal") await dexie.goal.update(item.id, { deletedAt: null, updatedAt: now });
                if (item.type === "accomplishment") await dexie.accomplishment.update(item.id, { deletedAt: null, updatedAt: now });
            },
            { success: `${labelFor(item.type).charAt(0).toUpperCase()}${labelFor(item.type).slice(1)} restored`, failure: `Could not restore this ${labelFor(item.type)}` },
        );
    }

    async function confirmPermanentDelete() {
        if (!pendingDelete) return;
        const item = pendingDelete;
        const deleted = await withToast(() => permanentlyDeleteRecord(item.type, item.id), {
            success: `${labelFor(item.type).charAt(0).toUpperCase()}${labelFor(item.type).slice(1)} deleted permanently`,
            failure: `Could not delete this ${labelFor(item.type)}`,
        });
        if (deleted) setPendingDelete(null);
    }

    return (
        <div className="page animate-rise">
            <div data-tour-target="tour-archive-intro">
                <PageIntro number="05" eyebrow="Archive" title="Things set aside." description="Restore something you archived, or delete it permanently when you are sure." />
            </div>

            <div className="mt-10 grid gap-5 sm:mt-14 lg:mt-20">
                {isLoading ? (
                    <div className="panel text-paper-muted p-8 text-sm">Loading archive...</div>
                ) : (
                    <>
                        <ArchiveSection title="Entries" icon={BookOpenText} items={archivedEntries} empty="No archived entries" onRestore={(item) => void restore(item)} onDelete={setPendingDelete} />
                        <ArchiveSection title="Goals" icon={Flag} items={archivedGoals} empty="No archived goals" onRestore={(item) => void restore(item)} onDelete={setPendingDelete} />
                        <ArchiveSection title="Milestones" icon={Sparkles} items={archivedAccomplishments} empty="No archived milestones" onRestore={(item) => void restore(item)} onDelete={setPendingDelete} />
                    </>
                )}
            </div>

            {pendingDelete && (
                <AlertDialog open onOpenChange={(open) => !open && setPendingDelete(null)}>
                    <AlertDialogContent size="sm" className="bg-ink!">
                        <AlertDialogHeader>
                            <AlertDialogMedia className="bg-accent-clay/10 text-accent-clay">
                                <Trash2 />
                            </AlertDialogMedia>
                            <AlertDialogTitle className="font-britney-bold text-2xl">Delete this {labelFor(pendingDelete.type)} permanently?</AlertDialogTitle>
                            <AlertDialogDescription className="text-paper-muted">This will permanently remove &apos;{pendingDelete.title}&apos; from this device and your cloud sync. This cannot be undone.</AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel className="text-paper-muted rounded-full">Cancel</AlertDialogCancel>
                            <AlertDialogAction variant="destructive" className="rounded-full" onClick={() => void confirmPermanentDelete()}>
                                Delete permanently
                            </AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            )}
        </div>
    );
}
