"use client";
import EmptyState from "@/components/empty-state";
import { CardListSkeleton } from "@/components/loading-skeletons";
import PageIntro from "@/components/page-intro";
import PageLayout from "@/components/page-layout";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogMedia, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useCurrentUser } from "@/hooks/custom/use-current-user";
import { withToast } from "@/lib/feedback";
import { dexie } from "@/lib/dexie/dexie";
import { JOURNAL_TOUR_ACTION_EVENT } from "@/lib/journal";
import { Accomplishment } from "@/types/models";
import { cn } from "cn";
import { format } from "date-fns";
import { useLiveQuery } from "dexie-react-hooks";
import { Edit2, Plus, Sparkles, Trash2 } from "lucide-react";
import { SubmitEvent, useState } from "react";
import { v4 as uuidv4 } from "uuid";

type AccomplishmentPayload = { goalId: string; title: string; description: string };

const DEFAULT_PAYLOAD: AccomplishmentPayload = { title: "", goalId: "", description: "" };

export default function AccomplishmentPage() {
    const { currentUser } = useCurrentUser();

    const [showDeleted, setShowDeleted] = useState(false);
    const [payload, setPayload] = useState<AccomplishmentPayload>(DEFAULT_PAYLOAD);

    const [accomplishmentToUpdate, setAccomplishmentToUpdate] = useState<Accomplishment | null>(null);
    const [accomplishmentToDelete, setAccomplishmentToDelete] = useState<Accomplishment | null>(null);

    const accomplishments = useLiveQuery(() => dexie.accomplishment.toArray());
    const goals = useLiveQuery(() => dexie.goal.toArray());
    const isLoading = accomplishments === undefined || goals === undefined;

    const ownAccomplishments = (accomplishments || []).filter((item) => item.userId === currentUser?.id);

    const ownGoals = (goals || []).filter((goal) => goal.userId === currentUser?.id && !goal.deletedAt);

    const goalMap = new Map((goals || []).map((goal) => [goal.id, goal]));

    const filteredAccomplishments = ownAccomplishments.filter(({ deletedAt }) => (showDeleted ? true : !deletedAt)).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    async function submitAccomplishment(e: SubmitEvent<HTMLFormElement>) {
        e.preventDefault();
        if (!currentUser) return;
        const editing = !!accomplishmentToUpdate;
        const saved = await withToast(
            async () => {
                const now = new Date().toISOString();
                if (accomplishmentToUpdate) {
                    await dexie.accomplishment.update(accomplishmentToUpdate.id, { goalId: payload.goalId, title: payload.title, description: payload.description || undefined, updatedAt: now });
                    setAccomplishmentToUpdate(null);
                } else {
                    await dexie.accomplishment.add({ id: uuidv4(), userId: currentUser.id, createdAt: now, updatedAt: now, deletedAt: null, title: payload.title, goalId: payload.goalId, description: payload.description || undefined });
                }
            },
            { success: editing ? "Milestone updated" : "Milestone saved", failure: editing ? "Could not update the milestone" : "Could not save the milestone" },
        );
        if (!saved) return;
        setPayload(DEFAULT_PAYLOAD);
        if (!editing) window.dispatchEvent(new CustomEvent(JOURNAL_TOUR_ACTION_EVENT, { detail: "milestone-saved" }));
    }

    function selectAccomplishmentToEdit(accomplishment: Accomplishment) {
        setAccomplishmentToUpdate(accomplishment);
        setPayload({ title: accomplishment.title, goalId: accomplishment.goalId, description: accomplishment.description || "" });
    }

    function resetFields() {
        setAccomplishmentToUpdate(null);
        setPayload(DEFAULT_PAYLOAD);
    }

    async function deleteAccomplishment() {
        if (!accomplishmentToDelete) return;
        const deleted = await withToast(
            async () => {
                const now = new Date().toISOString();
                await dexie.accomplishment.update(accomplishmentToDelete.id, { deletedAt: now, updatedAt: now });
                setAccomplishmentToDelete(null);
                if (accomplishmentToUpdate?.id === accomplishmentToDelete.id) resetFields();
            },
            { success: "Milestone archived", failure: "Could not archive the milestone" },
        );
        if (!deleted) return;
    }

    async function deleteAccomplishments() {
        const archivedCount = ownAccomplishments.filter(({ deletedAt }) => !deletedAt).length;
        const deleted = await withToast(
            async () => {
                const now = new Date().toISOString();
                await dexie.accomplishment.bulkUpdate(ownAccomplishments.filter(({ deletedAt }) => !deletedAt).map(({ id }) => ({ key: id, changes: { deletedAt: now, updatedAt: now } })));
                resetFields();
            },
            { success: "Milestones archived", failure: "Could not archive milestones", detail: `${archivedCount} milestones moved to the archive.` },
        );
        if (!deleted) return;
    }

    const groups = ownGoals.map((goal) => ({ goal, items: filteredAccomplishments.filter((item) => item.goalId === goal.id) })).filter((group) => group.items.length);
    const ungrouped = filteredAccomplishments.filter((item) => !goalMap.get(item.goalId) || goalMap.get(item.goalId)?.deletedAt);

    function renderItem(item: Accomplishment, index: number) {
        return (
            <li key={item.id} className={cn("group animate-rise border-paper/10 flex items-start gap-4 border-b py-4 last:border-0", item.deletedAt && "opacity-40")} style={{ animationDelay: `${Math.min(index, 6) * 40}ms` }}>
                <span className="bg-accent-forest/10 text-accent-forest mt-1 flex size-7 shrink-0 items-center justify-center rounded-full">
                    <Sparkles className="size-3.5" strokeWidth={1.7} />
                </span>
                <div className="min-w-0 flex-1">
                    <div className="flex flex-col gap-1 sm:flex-row sm:flex-wrap sm:items-baseline sm:justify-between sm:gap-x-4">
                        <p className="font-britney-bold text-lg leading-snug sm:text-xl">{item.title}</p>
                        <span className="text-paper-muted shrink-0 text-[10px] tracking-[0.12em] uppercase">{format(new Date(item.createdAt), "MMM d, yyyy")}</span>
                    </div>
                    {item.description && <p className="text-paper-muted mt-1.5 text-sm leading-relaxed">{item.description}</p>}
                    {item.deletedAt && <p className="text-accent-clay mt-2 text-[10px] font-semibold tracking-[0.2em] uppercase">Archived</p>}
                </div>
                {!item.deletedAt && (
                    <div className="flex shrink-0 gap-0.5 opacity-100 transition-opacity sm:opacity-40 sm:group-hover:opacity-100">
                        <Button variant="ghost" size="icon-xs" onClick={() => selectAccomplishmentToEdit(item)} aria-label="Edit milestone" className="text-paper-muted hover:bg-paper/10 hover:text-paper">
                            <Edit2 className="size-3.5" />
                        </Button>
                        <Button variant="ghost" size="icon-xs" onClick={() => setAccomplishmentToDelete(item)} aria-label="Archive milestone" className="text-paper-muted hover:bg-accent-clay/10 hover:text-accent-clay">
                            <Trash2 className="size-3.5" />
                        </Button>
                    </div>
                )}
            </li>
        );
    }
    return (
        <>
            <PageLayout
                intro={
                    <PageIntro
                        number="03"
                        eyebrow="Proof of movement"
                        title={
                            <>
                                Small wins, <br /> quietly collected.
                            </>
                        }
                        description="Every step forward deserves to be seen. Attach each milestone to a goal and watch the distance you have travelled."
                        aside={
                            <div className="flex flex-col items-start gap-2 lg:items-end">
                                <span className="font-britney-light text-paper-muted text-6xl leading-none">
                                    {ownAccomplishments
                                        .filter((item) => !item.deletedAt)
                                        .length.toString()
                                        .padStart(2, "0")}
                                </span>
                                <span className="editorial-kicker text-paper-muted">Moments noted</span>
                            </div>
                        }
                    />
                }
                form={
                    <>
                        <div className="mb-7 flex items-start justify-between gap-4">
                            <div>
                                <p className="editorial-kicker">A moment worth marking</p> <h2 className="font-britney-bold mt-2 text-3xl tracking-tight">{accomplishmentToUpdate ? "Edit this milestone" : "Log a milestone"}</h2>
                            </div>
                            <Sparkles className="text-accent-clay size-6 shrink-0" strokeWidth={1.5} />
                        </div>
                        <form onSubmit={submitAccomplishment} className="space-y-4 sm:space-y-5">
                            <div>
                                <label className="field-label" htmlFor="accomplishment-goal">
                                    Part of which goal?
                                </label>
                                <Select
                                    value={payload.goalId}
                                    items={ownGoals.map(({ id, title }) => ({ label: title, value: id }))}
                                    onValueChange={(value) => typeof value === "string" && setPayload((current) => ({ ...current, goalId: value }))}
                                >
                                    <SelectTrigger id="accomplishment-goal" data-tour-target="tour-milestone-goal" className="field h-auto! w-full py-3!">
                                        <SelectValue placeholder="Choose a goal..." />
                                    </SelectTrigger>
                                    <SelectContent alignItemWithTrigger={false} className="bg-ink">
                                        <SelectGroup>
                                            {ownGoals.map((goal, index) => (
                                                <SelectItem key={goal.id} value={goal.id}>
                                                    <span className="text-paper-muted">{(index + 1).toString().padStart(2, "0")}.</span> {goal.title}
                                                </SelectItem>
                                            ))}
                                        </SelectGroup>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div>
                                <label className="field-label" htmlFor="accomplishment-title">
                                    What happened?
                                </label>
                                <Input
                                    value={payload.title}
                                    id="accomplishment-title"
                                    data-tour-target="tour-milestone-title"
                                    placeholder="A step I am proud of..."
                                    className="field font-britney text-lg"
                                    onChange={(e) => setPayload((current) => ({ ...current, title: e.target.value }))}
                                />
                            </div>
                            <div>
                                <label className="field-label" htmlFor="accomplishment-description">
                                    A few more words <span className="text-paper-muted tracking-normal normal-case">(optional)</span>
                                </label>
                                <Textarea
                                    value={payload.description}
                                    id="accomplishment-description"
                                    className="field min-h-28 leading-relaxed"
                                    placeholder="How did it feel? What changed?"
                                    onChange={(e) => setPayload((current) => ({ ...current, description: e.target.value }))}
                                />
                            </div>
                            <div className="flex flex-wrap items-center gap-3 pt-1">
                                <Button type="submit" data-tour-target="tour-milestone-save" disabled={!payload.title.trim() || !payload.goalId || !currentUser} variant={"outline"} className="rounded-full px-5">
                                    {accomplishmentToUpdate ? "Save changes" : "Mark it down"} {!accomplishmentToUpdate && <Plus className="size-4" />}
                                </Button>
                                {accomplishmentToUpdate && (
                                    <Button type="button" variant="ghost" onClick={resetFields} className="rounded-full px-5">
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
                                <h2 className="font-britney-bold text-2xl">Along the way</h2>
                                <span className="text-paper-muted text-xs">{filteredAccomplishments.length} shown</span>
                            </div>
                            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                                <div className="flex items-center gap-2">
                                    <Checkbox id="show-deleted" checked={showDeleted} onCheckedChange={(checked) => setShowDeleted(checked === true)} />
                                    <Label htmlFor="show-deleted" className="text-paper-muted!">
                                        Show archived
                                    </Label>
                                </div>
                                <Button variant="ghost" size="sm" onClick={deleteAccomplishments} disabled={!ownAccomplishments.some((item) => !item.deletedAt)} className="text-paper-muted hover:bg-paper/10 hover:text-paper">
                                    Archive all
                                </Button>
                            </div>
                        </div>
                        {isLoading ? (
                            <CardListSkeleton />
                        ) : !filteredAccomplishments.length ? (
                            <div className="border-paper/20 bg-ink/35 rounded-[28px] border border-dashed p-6 backdrop-blur-md">
                                <EmptyState icon={<Sparkles className="size-6" />} title="The first step is still ahead" description="Set a goal, then record the smallest sign of progress. It all counts." />
                            </div>
                        ) : (
                            <div className="space-y-5">
                                {groups.map(({ goal, items }, groupIndex) => (
                                    <div key={goal.id} className="panel-soft animate-rise p-6 sm:p-7" style={{ animationDelay: `${groupIndex * 60}ms` }}>
                                        <div className="border-paper/10 mb-1 flex items-start justify-between gap-4 border-b pb-4">
                                            <div className="min-w-0">
                                                <p className="text-accent-clay text-[10px] font-semibold tracking-[0.22em] uppercase">Toward</p>
                                                <h3 className="font-britney-bold mt-1.5 text-xl tracking-tight sm:text-2xl">{goal.title}</h3>
                                            </div>
                                            <span className="font-britney-light text-paper-muted shrink-0 text-3xl">{items.length.toString().padStart(2, "0")}</span>
                                        </div>
                                        <ul>{items.map((item, index) => renderItem(item, index))}</ul>
                                    </div>
                                ))}
                                {ungrouped.length > 0 && (
                                    <div className="panel-soft animate-rise p-6 sm:p-7">
                                        <div className="border-paper/10 mb-1 border-b pb-4">
                                            <p className="text-accent-clay text-[10px] font-semibold tracking-[0.22em] uppercase">Without a goal</p>
                                            <h3 className="font-britney-bold mt-1.5 text-xl tracking-tight sm:text-2xl">Elsewhere</h3>
                                        </div>
                                        <ul>{ungrouped.map((item, index) => renderItem(item, index))}</ul>
                                    </div>
                                )}
                            </div>
                        )}
                    </>
                }
            />
            {accomplishmentToDelete && (
                <AlertDialog open onOpenChange={(open) => !open && setAccomplishmentToDelete(null)}>
                    <AlertDialogContent size="sm" className="bg-ink!">
                        <AlertDialogHeader>
                            <AlertDialogMedia className="bg-accent-clay/10 text-accent-clay">
                                <Trash2 />
                            </AlertDialogMedia>
                            <AlertDialogTitle className="font-britney-bold text-2xl">Archive this milestone?</AlertDialogTitle>
                            <AlertDialogDescription className="text-paper-muted">&apos;{accomplishmentToDelete.title}&apos; will move out of view. Turn on &ldquo;Show archived&rdquo; to find it again.</AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel>Keep it</AlertDialogCancel>
                            <AlertDialogAction variant="destructive" onClick={deleteAccomplishment}>
                                Archive
                            </AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            )}
        </>
    );
}
