"use client";

import { useTourAuth } from "@/components/app-tour";
import BackupPanel from "@/components/backup-panel";
import { useBackground } from "@/components/bg-switch";
import PageIntro from "@/components/page-intro";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useCurrentUser } from "@/hooks/custom/use-current-user";
import { clearLocalJournalData } from "@/lib/dexie/clear";
import { showToast, withToast } from "@/lib/feedback";
import { cleanProfileName, JOURNAL_PLACEHOLDER_NAME, JOURNAL_RESET_PENDING_KEY, JOURNAL_START_TOUR_EVENT } from "@/lib/journal";
import { createClient } from "@/lib/supabase/client";
import { syncJournal, withJournalSyncPaused } from "@/lib/sync/journal-sync";
import { cn } from "cn";
import { Compass, Image as ImageIcon, LogOut, RefreshCw, UserRound } from "lucide-react";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";

const RESET_CONFIRMATION = "DELETE JOURNAL DATA";

function TourSection() {
    const { ready, signedIn } = useTourAuth();
    if (!ready || !signedIn) return null;

    return (
        <section className="panel animate-enter-delayed overflow-hidden p-5 sm:p-8">
            <div className="flex h-full flex-col justify-between gap-6">
                <div className="flex items-start gap-3">
                    <span className="border-paper/15 bg-paper/10 flex size-9 shrink-0 items-center justify-center rounded-full border">
                        <Compass className="size-4" />
                    </span>
                    <div>
                        <h2 className="font-britney-bold text-xl">Take a tour</h2>
                        <p className="text-paper-muted mt-1 text-xs leading-relaxed">A quick introduction to entries, goals, milestones, and the rest of the journal.</p>
                    </div>
                </div>
                <Button type="button" variant="outline" className="w-fit rounded-full" onClick={() => window.dispatchEvent(new Event(JOURNAL_START_TOUR_EVENT))}>
                    Start the tour
                </Button>
            </div>
        </section>
    );
}

function JournalDataResetPanel() {
    const [confirmation, setConfirmation] = useState("");
    const [resetting, setResetting] = useState(false);
    const [error, setError] = useState("");

    async function resetJournal() {
        setResetting(true);
        setError("");
        try {
            await withJournalSyncPaused(async () => {
                const response = await fetch("/api/reset-journal", {
                    method: "POST",
                    cache: "no-store",
                    credentials: "same-origin",
                    body: JSON.stringify({ confirmation }),
                    headers: { "Content-Type": "application/json" },
                });
                const result = (await response.json().catch(() => null)) as { error?: string } | null;
                if (!response.ok) throw new Error(result?.error || "Cloud reset failed. Local data was left untouched.");

                // Only erase local state after the server confirms its transaction committed.
                window.localStorage.setItem(JOURNAL_RESET_PENDING_KEY, "true");
                await clearLocalJournalData();
                setConfirmation("");
            });
            showToast("Journal reset", "Local and cloud journal data were cleared. Your sign-in accounts remain.", "success");
        } catch (resetError) {
            const message = resetError instanceof Error ? resetError.message : "Reset failed. Please try again.";
            setError(message);
            showToast("Reset failed", message, "error");
        } finally {
            setResetting(false);
        }
    }

    return (
        <section className="panel border-accent-clay/30 animate-enter-delayed overflow-hidden p-5 sm:p-8 lg:col-span-2">
            <div className="max-w-2xl space-y-4">
                <div>
                    <p className="text-accent-clay text-[10px] font-semibold tracking-[0.2em] uppercase">Permanent action</p>
                    <h2 className="font-britney-bold mt-2 text-xl">Delete journal data</h2>
                    <p className="text-paper-muted mt-2 text-sm leading-relaxed">
                        Permanently clears all entries, goals, milestones, deletion records, and pending local sync data on this device and in your cloud journal. Your account, profile name, preferences, and sign-in details stay intact.
                    </p>
                </div>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                    <div className="min-w-0 flex-1">
                        <Label htmlFor="reset-confirmation" className="field-label">
                            Type <span className="text-accent-clay">&apos;{RESET_CONFIRMATION}&apos;</span> to confirm
                        </Label>
                        <Input id="reset-confirmation" className="field mt-2" value={confirmation} onChange={(event) => setConfirmation(event.target.value)} autoComplete="off" disabled={resetting} />
                    </div>
                    <Button type="button" variant="destructive" disabled={resetting || confirmation !== RESET_CONFIRMATION} onClick={resetJournal} className="rounded-full">
                        {resetting ? "Deleting..." : "Delete journal data"}
                    </Button>
                </div>
                {error && (
                    <p role="alert" className="text-accent-clay text-sm">
                        {error}
                    </p>
                )}
            </div>
        </section>
    );
}

function ProfileForm({ name, onSave, onSignOut, onSync }: { name: string; onSave: (name: string) => Promise<void>; onSignOut: () => Promise<void>; onSync: () => Promise<void> }) {
    const [value, setValue] = useState(name);
    const [saving, setSaving] = useState(false);
    const [syncing, setSyncing] = useState(false);

    const cleanedValue = cleanProfileName(value);
    const submit = async (e: FormEvent) => {
        e.preventDefault();
        if (!cleanedValue) return;

        setSaving(true);
        try {
            await withToast(() => onSave(cleanedValue), { success: "Name saved", failure: "Could not save your name", detail: "Your journal will sync when online." });
        } finally {
            setSaving(false);
        }
    };

    return (
        <form onSubmit={submit} className="space-y-5">
            <div className="flex items-start gap-3">
                <span className="border-paper/15 bg-paper/10 flex size-9 shrink-0 items-center justify-center rounded-full border">
                    <UserRound className="size-4" />
                </span>
                <div>
                    <h2 className="font-britney-bold text-xl">Profile</h2>
                    <p className="text-paper-muted mt-1 text-xs leading-relaxed">The name shown around your journal.</p>
                </div>
            </div>

            <div>
                <Label htmlFor="settings-name" className="field-label">
                    Name
                </Label>
                <Input id="settings-name" className="field mt-2" value={value} onChange={(e) => setValue(e.target.value)} placeholder="Your name" autoComplete="name" aria-invalid={value.trim() === JOURNAL_PLACEHOLDER_NAME} />
                {value.trim() === JOURNAL_PLACEHOLDER_NAME && <p className="text-accent-clay mt-2 text-xs">Choose a name of your own instead of the placeholder.</p>}
            </div>

            <div className="flex items-center gap-3">
                <Button type="submit" disabled={saving || !cleanedValue} className="bg-paper text-ink hover:bg-paper/90 rounded-full px-5 font-semibold">
                    {saving ? "Saving..." : "Save name"}
                </Button>
            </div>

            <div className="border-paper/10 flex items-center justify-between gap-4 border-t pt-5">
                <div>
                    <p className="text-sm font-medium">Cloud sync</p>
                    <p className="text-paper-muted mt-1 text-xs">Pull and push the latest changes now.</p>
                </div>

                <Button
                    type="button"
                    variant="outline"
                    disabled={syncing}
                    onClick={async () => {
                        setSyncing(true);
                        try {
                            await onSync();
                        } finally {
                            setSyncing(false);
                        }
                    }}
                    className="rounded-full"
                >
                    <RefreshCw className={cn("mr-2 size-4", syncing && "animate-spin")} />
                    {syncing ? "Syncing..." : "Sync now"}
                </Button>
            </div>

            <div className="border-paper/10 flex items-center justify-between gap-4 border-t pt-5">
                <div>
                    <p className="text-sm font-medium">Sign out</p>
                    <p className="text-paper-muted mt-1 text-xs">Sign out of your cloud account.</p>
                </div>

                <Button type="button" variant="outline" onClick={onSignOut} className="rounded-full">
                    <LogOut className="mr-2 size-4" />
                    Sign out
                </Button>
            </div>
        </form>
    );
}

function AtmosphereSection() {
    const { image, autoCycle, intervalMs, options, intervalOptions, selectBackground, setAutoCycle, setIntervalMs } = useBackground();

    return (
        <div className="space-y-6">
            <div className="flex items-start gap-3">
                <span className="border-paper/15 bg-paper/10 flex size-9 shrink-0 items-center justify-center rounded-full border">
                    <ImageIcon className="size-4" />
                </span>
                <div>
                    <h2 className="font-britney-bold text-xl">Atmosphere</h2>
                    <p className="text-paper-muted mt-1 text-xs leading-relaxed">Choose a backdrop and decide how it moves.</p>
                </div>
            </div>

            <div className="flex items-center justify-between gap-4">
                <div>
                    <Label htmlFor="auto-cycle" className="field-label">
                        Auto cycle
                    </Label>
                    <p className="text-paper-muted mt-1 text-xs">Slowly rotate through the backgrounds.</p>
                </div>
                <Checkbox id="auto-cycle" checked={autoCycle} onCheckedChange={(checked) => setAutoCycle(checked === true)} />
            </div>

            <div>
                <p className="field-label mb-3">Chosen background</p>
                <div className="grid grid-cols-5 gap-2 sm:grid-cols-9">
                    {options.map((option) => (
                        <button
                            key={option.value}
                            type="button"
                            aria-label={`Use background ${option.label}`}
                            aria-pressed={image === option.value}
                            onClick={() => selectBackground(option.value)}
                            style={{ backgroundImage: `url('/backgrounds/${option.value}.jpg')` }}
                            className={cn("border-paper/15 relative aspect-square rounded-lg border bg-cover bg-center transition-all hover:scale-105", image === option.value && "ring-paper ring-2 ring-offset-2 ring-offset-(--color-ink)")}
                        />
                    ))}
                </div>
            </div>

            <div className="flex items-center justify-between gap-4">
                <div>
                    <Label htmlFor="cycle-interval" className="field-label">
                        Cycle every
                    </Label>
                    <p className="text-paper-muted mt-1 text-xs">Only applies while auto cycle is on.</p>
                </div>
                <Select
                    value={String(intervalMs)}
                    items={intervalOptions}
                    onValueChange={(value) => {
                        if (typeof value === "string") setIntervalMs(Number(value));
                    }}
                >
                    <SelectTrigger id="cycle-interval" className="border-paper/15 bg-paper/5 w-24">
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent alignItemWithTrigger={false} className="bg-ink min-w-24">
                        <SelectGroup>
                            {intervalOptions.map((option) => (
                                <SelectItem key={option.value} value={option.value}>
                                    {option.label}
                                </SelectItem>
                            ))}
                        </SelectGroup>
                    </SelectContent>
                </Select>
            </div>
        </div>
    );
}

export default function SettingsPage() {
    const router = useRouter();
    const supabase = createClient();
    const { currentUser, updateName } = useCurrentUser();

    async function handleSignOut() {
        try {
            const { error } = await supabase.auth.signOut();
            if (error) throw error;
            showToast("Signed out", "Your journal is still saved on this device.", "success");
            router.replace("/");
        } catch (error) {
            showToast("Could not sign out", "Please try again.", "error");
            console.error("Sign out failed:", error);
        }
    }

    async function handleSync() {
        try {
            const { data, error } = await supabase.auth.getUser();
            if (error) throw error;
            if (!data.user) {
                showToast("Sign in to sync", "Cloud sync needs a signed-in account.", "warning");
                return;
            }

            await withToast(() => syncJournal(data.user.id), {
                success: "Journal synced",
                failure: "Could not sync journal",
                detail: "Your local and cloud journals were checked.",
            });
        } catch (error) {
            if (error instanceof Error && error.message === "JOURNAL_ACCOUNT_MISMATCH") {
                showToast("This journal belongs to another account", "Sign in with the account already linked to this device.", "error");
                router.replace("/account-mismatch");
                return;
            }
            console.error("Manual sync failed:", error);
            showToast("Could not sync journal", "Check your connection and try again.", "error");
        }
    }

    return (
        <div className="page animate-rise">
            <PageIntro number="04" eyebrow="Settings" title="Made yours." description="Your name, your atmosphere, and a safe copy of everything you have written." />

            <div className="mt-10 grid gap-5 sm:mt-14 lg:mt-20 lg:grid-cols-2">
                <section data-tour-target="tour-settings-profile" className="panel animate-enter-delayed overflow-hidden p-5 sm:p-8">
                    {currentUser ? (
                        <ProfileForm key={currentUser.name ?? "profile"} name={currentUser.name ?? ""} onSave={updateName} onSignOut={handleSignOut} onSync={handleSync} />
                    ) : (
                        <div className="space-y-5">
                            <Skeleton className="h-9 w-40" />
                            <Skeleton className="h-10 w-full" />
                            <Skeleton className="h-9 w-28" />
                        </div>
                    )}
                </section>

                <section className="panel animate-enter-delayed overflow-hidden p-5 sm:p-8">
                    <AtmosphereSection />
                </section>

                <TourSection />

                <section className="panel animate-enter-delayed overflow-hidden p-5 sm:p-8 lg:col-span-2">
                    <BackupPanel />
                </section>
                <JournalDataResetPanel />
            </div>
        </div>
    );
}
