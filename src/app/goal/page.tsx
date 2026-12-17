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
import { Textarea } from "@/components/ui/textarea";
import { useCurrentUser } from "@/hooks/custom/use-current-user";
import { dexie } from "@/lib/dexie/dexie";
import { withToast } from "@/lib/feedback";
import { JOURNAL_TOUR_ACTION_EVENT } from "@/lib/journal";
import { Goal, GoalPayload } from "@/types/models";
import { cn } from "cn";
import { format } from "date-fns";
import { useLiveQuery } from "dexie-react-hooks";
import { Check, Edit2, Flag, Plus, Trash2 } from "lucide-react";
import { SubmitEvent, useState } from "react";
import { v4 as uuidv4 } from "uuid";
const DEFAULT_GOAL: GoalPayload = { title: "", description: "" };
export default function GoalPage() {
    const { currentUser } = useCurrentUser();

    const [showDeleted, setShowDeleted] = useState(false);
    const [goalToUpdate, setGoalToUpdate] = useState<Goal | null>(null);
    const [goalToDelete, setGoalToDelete] = useState<Goal | null>(null);
    const [goalPayload, setGoalPayload] = useState<GoalPayload>(DEFAULT_GOAL);

    const goals = useLiveQuery(() => dexie.goal.toArray());
    const isLoading = goals === undefined;

    const ownGoals = (goals || []).filter((goal) => goal.userId === currentUser?.id).sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

    const filteredGoals = ownGoals.filter(({ deletedAt }) => (showDeleted ? true : !deletedAt));

    const completedCount = ownGoals.filter((goal) => goal.accomplishedAt && !goal.deletedAt).length;

    async function submitGoal(e: SubmitEvent<HTMLFormElement>) {
        e.preventDefault();
        if (!currentUser) return;
        const editing = !!goalToUpdate;
        const saved = await withToast(
            async () => {
                if (goalToUpdate) {
                    await dexie.goal.update(goalToUpdate.id, { ...goalToUpdate, title: goalPayload.title, description: goalPayload.description || undefined, updatedAt: new Date().toISOString() });
                    setGoalToUpdate(null);
                } else {
                    const now = new Date().toISOString();
                    await dexie.goal.add({
                        id: uuidv4(),
                        userId: currentUser.id,
                        deletedAt: null,
                        accomplishedAt: null,
                        targetDate: undefined,
                        title: goalPayload.title,
                        createdAt: now,
                        updatedAt: now,
                        description: goalPayload.description || undefined,
                    });
                }
            },
            { success: editing ? "Goal updated" : "Goal saved", failure: editing ? "Could not update the goal" : "Could not save the goal" },
        );
        if (!saved) return;
        setGoalPayload(DEFAULT_GOAL);
        if (!editing) window.dispatchEvent(new CustomEvent(JOURNAL_TOUR_ACTION_EVENT, { detail: "goal-saved" }));
    }

    function selectGoalToEdit(goal: Goal) {
        setGoalToUpdate(goal);
        setGoalPayload({ title: goal.title, description: goal.description || "" });
    }

    function resetFields() {
        setGoalToUpdate(null);
        setGoalPayload(DEFAULT_GOAL);
    }

    async function toggleAccomplished(goal: Goal) {
        const completed = !goal.accomplishedAt;
        await withToast(
            async () => {
                const now = new Date().toISOString();
                await dexie.goal.update(goal.id, { accomplishedAt: completed ? now : null, updatedAt: now });
            },
            { success: completed ? "Goal completed" : "Goal reopened", failure: "Could not update the goal" },
        );
    }

    async function deleteGoal() {
        if (!goalToDelete) return;
        const deleted = await withToast(
            async () => {
                const now = new Date().toISOString();
                await dexie.goal.update(goalToDelete.id, { deletedAt: now, updatedAt: now });
                setGoalToDelete(null);
                if (goalToUpdate?.id === goalToDelete.id) resetFields();
            },
            { success: "Goal archived", failure: "Could not archive the goal" },
        );
        if (!deleted) return;
    }

    async function deleteGoals() {
        const archivedCount = ownGoals.filter(({ deletedAt }) => !deletedAt).length;
        const deleted = await withToast(
            async () => {
                const now = new Date().toISOString();
                await dexie.goal.bulkUpdate(ownGoals.filter(({ deletedAt }) => !deletedAt).map(({ id }) => ({ key: id, changes: { deletedAt: now, updatedAt: now } })));
                resetFields();
            },
            { success: "Goals archived", failure: "Could not archive goals", detail: `${archivedCount} goals moved to the archive.` },
        );
        if (!deleted) return;
    }

    return (
        <>
            <PageLayout
                intro={
                    <PageIntro
                        number="02"
                        eyebrow="Things becoming real"
                        title={
                            <>
                                What you are <br /> moving toward.
                            </>
                        }
                        description="Goals are not deadlines. They are quiet promises to yourself — and a place to notice how far you have come."
                        aside={
                            <div className="flex items-center gap-6 lg:pb-2">
                                <div className="text-right">
                                    <span className="font-britney-light text-paper-muted block text-4xl leading-none">
                                        {ownGoals
                                            .filter((goal) => !goal.deletedAt)
                                            .length.toString()
                                            .padStart(2, "0")}
                                    </span>
                                    <span className="editorial-kicker text-paper-muted">In motion</span>
                                </div>
                                <div className="bg-paper/15 h-10 w-px" />
                                <div className="text-right">
                                    <span className="font-britney-light block text-4xl leading-none">{completedCount.toString().padStart(2, "0")}</span> <span className="editorial-kicker text-paper-muted">Accomplished</span>
                                </div>
                            </div>
                        }
                    />
                }
                form={
                    <>
                        <div className="mb-7 flex items-start justify-between gap-4">
                            <div>
                                <p className="editorial-kicker">A new intention</p> <h2 className="font-britney-bold mt-2 text-3xl tracking-tight">{goalToUpdate ? "Refine this goal" : "Name the thing you want"}</h2>
                            </div>
                            <Flag className="text-accent-clay size-6 shrink-0" strokeWidth={1.5} />
                        </div>
                        <form onSubmit={submitGoal} className="space-y-4 sm:space-y-5">
                            <div>
                                <label className="field-label" htmlFor="goal-title">
                                    The goal
                                </label>
                                <Input id="goal-title" data-tour-target="tour-goal-title" className="field font-britney text-xl!" value={goalPayload.title} onChange={(e) => setGoalPayload((current) => ({ ...current, title: e.target.value }))} placeholder="I want to..." />
                            </div>
                            <div>
                                <label className="field-label" htmlFor="goal-description">
                                    Why it matters <span className="text-paper-muted tracking-normal normal-case">(optional)</span>
                                </label>
                                <Textarea
                                    id="goal-description"
                                    data-tour-target="tour-goal-description"
                                    className="field min-h-28 px-5! py-4! leading-relaxed"
                                    value={goalPayload.description}
                                    onChange={(e) => setGoalPayload((current) => ({ ...current, description: e.target.value }))}
                                    placeholder="A little context for your future self..."
                                />
                            </div>
                            <div className="flex flex-wrap items-center gap-3 pt-1">
                                <Button type="submit" data-tour-target="tour-goal-save" disabled={!goalPayload.title.trim() || !currentUser} variant={"outline"} className="rounded-full px-5">
                                    {goalToUpdate ? "Save changes" : "Set this goal"} {!goalToUpdate && <Plus className="size-4" />}
                                </Button>
                                {goalToUpdate && (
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
                                <h2 className="font-britney-bold text-2xl">The path ahead</h2> <span className="text-paper-muted text-xs">{filteredGoals.length} shown</span>
                            </div>
                            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                                <div className="flex items-center gap-2">
                                    <Checkbox id="show-deleted" checked={showDeleted} onCheckedChange={(checked) => setShowDeleted(checked === true)} />
                                    <Label htmlFor="show-deleted" className="text-paper-muted!">
                                        Show archived
                                    </Label>
                                </div>
                                <Button variant="ghost" size="sm" onClick={deleteGoals} disabled={!ownGoals.some((goal) => !goal.deletedAt)} className="text-paper-muted hover:bg-paper/10 hover:text-paper">
                                    Archive all
                                </Button>
                            </div>
                        </div>
                        {isLoading ? (
                            <CardListSkeleton />
                        ) : !filteredGoals.length ? (
                            <div className="border-paper/20 bg-ink/35 rounded-[28px] border border-dashed p-6 backdrop-blur-md">
                                <EmptyState icon={<Flag className="size-6" />} title="Nothing on the horizon yet" description="Every big thing begins as a sentence. Write yours above and let it take shape." />
                            </div>
                        ) : (
                            <div className="space-y-4">
                                {filteredGoals.map((goal, index) => (
                                    <article
                                        key={goal.id}
                                        className={cn(
                                            goal.deletedAt && "opacity-45",
                                            goal.accomplishedAt && !goal.deletedAt && "border-accent-forest/30",
                                            "group panel-soft animate-rise hover:border-paper/25 relative p-6 transition-all sm:p-7",
                                        )}
                                        style={{ animationDelay: `${Math.min(index, 6) * 45}ms` }}
                                    >
                                        <div className="flex items-start justify-between gap-4">
                                            <div className="flex items-start gap-3">
                                                <button
                                                    type="button"
                                                    disabled={!!goal.deletedAt}
                                                    onClick={() => toggleAccomplished(goal)}
                                                    aria-label={goal.accomplishedAt ? "Mark as not accomplished" : "Mark as accomplished"}
                                                    className={cn(
                                                        "mt-1 flex size-5 shrink-0 items-center justify-center rounded-full border transition-all",
                                                        goal.accomplishedAt ? "border-accent-forest bg-accent-forest" : "border-paper/30 hover:border-paper/60",
                                                    )}
                                                >
                                                    {goal.accomplishedAt && <Check className="size-3" strokeWidth={3} />}
                                                </button>
                                                <div className="min-w-0">
                                                    <p className="text-accent-clay text-[10px] font-semibold tracking-[0.22em] uppercase">{String(index + 1).padStart(2, "0")} · Intention</p>
                                                    <h3 className={cn("font-britney-bold mt-3 text-2xl leading-tight tracking-tight wrap-break-word sm:text-3xl", goal.accomplishedAt && "text-paper-muted line-through")}>{goal.title}</h3>
                                                </div>
                                            </div>
                                            {!goal.deletedAt && (
                                                <div className="flex shrink-0 gap-1">
                                                    <Button variant="ghost" size="icon-sm" onClick={() => selectGoalToEdit(goal)} aria-label="Edit goal" className="text-paper-muted hover:bg-paper/10 hover:text-paper">
                                                        <Edit2 className="size-4" />
                                                    </Button>
                                                    <Button variant="ghost" size="icon-sm" onClick={() => setGoalToDelete(goal)} aria-label="Archive goal" className="hover:text-accent-clay text-paper-muted hover:bg-paper/10">
                                                        <Trash2 className="size-4" />
                                                    </Button>
                                                </div>
                                            )}
                                        </div>
                                        <p className="text-paper-muted border-accent-clay/35 mt-5 border-l-2 pl-5 text-sm leading-relaxed">{goal.description || "No words attached — the intention is enough."}</p>
                                        <div className="mt-5 flex items-end justify-between gap-4">
                                            <span className="text-paper-muted shrink-0 text-[10px] tracking-[0.12em] uppercase">{format(new Date(goal.createdAt), "MMM d, yyyy")}</span>
                                            {goal.accomplishedAt && !goal.deletedAt && (
                                                <p className="text-accent-clay text-[10px] font-semibold tracking-[0.2em] uppercase">Accomplished on {format(new Date(goal.accomplishedAt), "MMMM d, yyyy")}</p>
                                            )}
                                            {goal.deletedAt && <p className="text-accent-clay text-[10px] font-semibold tracking-[0.2em] uppercase">Archived · hidden from view</p>}
                                        </div>
                                    </article>
                                ))}
                            </div>
                        )}
                    </>
                }
            />
            {goalToDelete && (
                <AlertDialog open onOpenChange={(open) => !open && setGoalToDelete(null)}>
                    <AlertDialogContent size="sm" className="bg-ink!">
                        <AlertDialogHeader>
                            <AlertDialogMedia className="bg-accent-clay/10 text-accent-clay">
                                <Trash2 />
                            </AlertDialogMedia>
                            <AlertDialogTitle className="font-britney-bold text-2xl">Archive this goal?</AlertDialogTitle>
                            <AlertDialogDescription className="text-paper-muted">&apos;{goalToDelete.title}&apos; will move out of view. Its milestones will remain part of your story.</AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel>Keep it</AlertDialogCancel>
                            <AlertDialogAction variant="destructive" onClick={deleteGoal}>
                                Archive
                            </AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            )}
        </>
    );
}
