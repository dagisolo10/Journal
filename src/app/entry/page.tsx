"use client";
import EmptyState from "@/components/empty-state";
import { EntryListSkeleton } from "@/components/loading-skeletons";
import PageIntro from "@/components/page-intro";
import PageLayout from "@/components/page-layout";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogMedia, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useCurrentUser } from "@/hooks/custom/use-current-user";
import { withToast } from "@/lib/feedback";
import { dexie } from "@/lib/dexie/dexie";
import { JOURNAL_TOUR_ACTION_EVENT } from "@/lib/journal";
import { Entry } from "@/types/models";
import { cn } from "cn";
import { format } from "date-fns";
import { useLiveQuery } from "dexie-react-hooks";
import { BookOpenText, Edit2, Plus, Quote, Trash2 } from "lucide-react";
import { SubmitEvent, useState } from "react";
import { v4 as uuidv4 } from "uuid";

type EntryPayload = { title: string; content: string };

const DEFAULT_PAYLOAD: EntryPayload = { title: "", content: "" };

export default function EntryPage() {
    const { currentUser } = useCurrentUser();

    const [showDeleted, setShowDeleted] = useState(false);

    const [payload, setPayload] = useState<EntryPayload>(DEFAULT_PAYLOAD);
    const [entryToUpdate, setEntryToUpdate] = useState<Entry | null>(null);
    const [entryToDelete, setEntryToDelete] = useState<Entry | null>(null);

    const entries = useLiveQuery(() => dexie.entry.toArray());
    const isLoading = entries === undefined;
    const ownEntries = (entries || []).filter((entry) => entry.userId === currentUser?.id).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    const filteredEntries = ownEntries.filter(({ deletedAt }) => (showDeleted ? true : !deletedAt));

    async function submitEntry(e: SubmitEvent<HTMLFormElement>) {
        e.preventDefault();
        if (!currentUser) return;
        const editing = !!entryToUpdate;
        const saved = await withToast(
            async () => {
                const now = new Date().toISOString();
                if (entryToUpdate) {
                    await dexie.entry.update(entryToUpdate.id, { updatedAt: now, content: payload.content, title: payload.title.trim() || undefined });
                    setEntryToUpdate(null);
                } else {
                    await dexie.entry.add({ id: uuidv4(), createdAt: now, updatedAt: now, deletedAt: null, userId: currentUser.id, content: payload.content, title: payload.title.trim() || undefined });
                }
            },
            { success: editing ? "Entry updated" : "Entry saved", failure: editing ? "Could not update the entry" : "Could not save the entry" },
        );
        if (!saved) return;
        setPayload(DEFAULT_PAYLOAD);
        if (!editing) window.dispatchEvent(new CustomEvent(JOURNAL_TOUR_ACTION_EVENT, { detail: "entry-saved" }));
    }

    function selectEntryToEdit(entry: Entry) {
        setEntryToUpdate(entry);
        setPayload({ title: entry.title || "", content: entry.content });
    }

    function resetFields() {
        setEntryToUpdate(null);
        setPayload(DEFAULT_PAYLOAD);
    }

    async function deleteEntry() {
        if (!entryToDelete) return;
        const deleted = await withToast(
            async () => {
                const now = new Date().toISOString();
                await dexie.entry.update(entryToDelete.id, { deletedAt: now, updatedAt: now });
                setEntryToDelete(null);
                if (entryToUpdate?.id === entryToDelete.id) resetFields();
            },
            { success: "Entry archived", failure: "Could not archive the entry" },
        );
        if (!deleted) return;
    }

    async function deleteEntries() {
        const archivedCount = ownEntries.filter(({ deletedAt }) => !deletedAt).length;
        const deleted = await withToast(
            async () => {
                const now = new Date().toISOString();
                await dexie.entry.bulkUpdate(ownEntries.filter(({ deletedAt }) => !deletedAt).map(({ id }) => ({ key: id, changes: { deletedAt: now, updatedAt: now } })));
                resetFields();
            },
            { success: "Entries archived", failure: "Could not archive entries", detail: `${archivedCount} entries moved to the archive.` },
        );
        if (!deleted) return;
    }
    return (
        <>
            <PageLayout
                intro={
                    <PageIntro
                        number="01"
                        eyebrow="Pages & passages"
                        title={
                            <>
                                A place for <br /> what you feel.
                            </>
                        }
                        description="Unhurried thoughts, small details, and the days you want to remember. Nothing here is shared — it is simply yours."
                        aside={
                            <div className="flex flex-col items-start gap-3 lg:items-end">
                                <span className="font-britney-light text-paper-muted text-6xl leading-none">
                                    {ownEntries
                                        .filter((entry) => !entry.deletedAt)
                                        .length.toString()
                                        .padStart(2, "0")}
                                </span>
                                <span className="editorial-kicker text-paper-muted">Entries kept</span>
                            </div>
                        }
                    />
                }
                form={
                    <>
                        <div className="mb-7 flex items-start justify-between gap-4">
                            <div>
                                <p className="editorial-kicker">The writing desk</p> <h2 className="font-britney-bold mt-2 text-3xl tracking-tight">{entryToUpdate ? "Return to this page" : "Begin a new page"}</h2>
                            </div>
                            <Quote className="text-accent-clay size-6 shrink-0" strokeWidth={1.5} />
                        </div>
                        <form onSubmit={submitEntry} className="space-y-4 sm:space-y-5">
                            <div>
                                <label className="field-label" htmlFor="entry-title">
                                    Title — if you like
                                </label>
                                <Input id="entry-title" data-tour-target="tour-entry-title" className="field font-britney text-lg!" value={payload.title} onChange={(e) => setPayload((current) => ({ ...current, title: e.target.value }))} placeholder="An untitled thought..." />
                            </div>
                            <div>
                                <label className="field-label" htmlFor="entry-content">
                                    The words themselves
                                </label>
                                <Textarea
                                    required
                                    id="entry-content"
                                    data-tour-target="tour-entry-content"
                                    value={payload.content}
                                    placeholder="What is on your mind today?"
                                    className="field min-h-56 rounded-2xl px-5 py-4 text-[15px] leading-7"
                                    onChange={(e) => setPayload((current) => ({ ...current, content: e.target.value }))}
                                />
                            </div>
                            <div className="flex flex-wrap items-center gap-3 pt-1">
                                <Button type="submit" data-tour-target="tour-entry-save" variant={"outline"} className="rounded-full px-5" disabled={!payload.content.trim() || !currentUser}>
                                    {entryToUpdate ? "Save changes" : "Keep this entry"} {!entryToUpdate && <Plus className="size-4" />}
                                </Button>
                                {entryToUpdate && (
                                    <Button type="button" variant="ghost" onClick={resetFields} className="text-paper-muted hover:text-paper rounded-full">
                                        Cancel
                                    </Button>
                                )}
                            </div>
                        </form>
                    </>
                }
                list={
                    <>
                        <div className="mb-5 flex flex-col gap-3 px-1 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-4">
                            <div className="flex items-baseline gap-3">
                                <h2 className="font-britney-bold text-2xl">Your pages</h2> <span className="text-paper-muted text-xs">{filteredEntries.length} shown</span>
                            </div>
                            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                                <div className="flex items-center gap-2">
                                    <Checkbox id="show-deleted" checked={showDeleted} onCheckedChange={(checked) => setShowDeleted(checked === true)} />
                                    <Label htmlFor="show-deleted" className="text-paper-muted!">
                                        Show archived
                                    </Label>
                                </div>
                                <Button variant="ghost" size="sm" onClick={deleteEntries} disabled={!ownEntries.some((entry) => !entry.deletedAt)} className="text-paper-muted hover:text-paper hover:bg-paper/10">
                                    Archive all
                                </Button>
                            </div>
                        </div>
                        {isLoading ? (
                            <EntryListSkeleton />
                        ) : !filteredEntries.length ? (
                            <div className="border-paper/20 bg-ink/35 rounded-[28px] border border-dashed p-6 backdrop-blur-md">
                                <EmptyState icon={<BookOpenText className="size-6" />} title="A blank page, waiting" description="Write the first thought that comes to mind. It does not need to be important to be worth keeping." />
                            </div>
                        ) : (
                            <div className="space-y-4">
                                {filteredEntries.map((entry, index) => (
                                    <article
                                        key={entry.id}
                                        style={{ animationDelay: `${Math.min(index, 6) * 45}ms` }}
                                        className={cn(entry.deletedAt && "opacity-45", "group animate-rise bg-ink/75 border-paper/12 hover:border-paper/25 rounded-[24px] border p-6 shadow-lg backdrop-blur-md transition-all sm:p-8")}
                                    >
                                        <div className="flex items-start justify-between gap-3 sm:gap-4">
                                            <div className="min-w-0">
                                                <p className="text-accent-clay text-[10px] font-semibold tracking-[0.22em] uppercase">
                                                    <span className="sm:hidden">
                                                        {format(new Date(entry.createdAt), "MMM d, yyyy")} · {format(new Date(entry.createdAt), "h:mm a")}
                                                    </span>
                                                    <span className="hidden sm:inline">
                                                        {format(new Date(entry.createdAt), "MMMM d, yyyy")} · {format(new Date(entry.createdAt), "h:mm a")}
                                                    </span>
                                                </p>
                                                <h3 className="font-britney-bold mt-3 text-2xl leading-tight tracking-tight wrap-break-word sm:text-3xl">{entry.title || "Untitled entry"}</h3>
                                            </div>
                                            <div className="flex shrink-0 items-center gap-1">
                                                {!entry.deletedAt && (
                                                    <>
                                                        <Button variant="ghost" size="icon-sm" onClick={() => selectEntryToEdit(entry)} aria-label="Edit entry" className="text-paper-muted hover:text-paper hover:bg-paper/10">
                                                            <Edit2 className="size-4" />
                                                        </Button>
                                                        <Button variant="ghost" size="icon-sm" onClick={() => setEntryToDelete(entry)} aria-label="Archive entry" className="hover:text-accent-clay text-paper-muted hover:bg-paper/10">
                                                            <Trash2 className="size-4" />
                                                        </Button>
                                                    </>
                                                )}
                                            </div>
                                        </div>
                                        <p className="border-accent-clay/40 text-paper-muted mt-5 border-l-2 pl-5 text-sm leading-7 whitespace-pre-wrap sm:text-[15px]">{entry.content}</p>
                                        {entry.deletedAt && <p className="text-accent-clay mt-5 text-[10px] font-semibold tracking-[0.2em] uppercase">Archived · hidden from view</p>}
                                    </article>
                                ))}
                            </div>
                        )}
                    </>
                }
            />
            {entryToDelete && (
                <AlertDialog open onOpenChange={(open) => !open && setEntryToDelete(null)}>
                    <AlertDialogContent size="sm" className="bg-ink!">
                        <AlertDialogHeader>
                            <AlertDialogMedia className="bg-accent-clay/10 text-accent-clay">
                                <Trash2 />
                            </AlertDialogMedia>
                            <AlertDialogTitle className="font-britney-bold text-2xl">Archive this entry?</AlertDialogTitle>
                            <AlertDialogDescription className="text-paper-muted">You can still find &apos;{entryToDelete.title || "Untitled entry"}&apos; by turning on &ldquo;Show archived&rdquo;.</AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel>Keep it</AlertDialogCancel>
                            <AlertDialogAction variant="destructive" onClick={deleteEntry}>
                                Archive
                            </AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            )}
        </>
    );
}
