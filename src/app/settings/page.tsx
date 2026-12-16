"use client";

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
import { cn } from "cn";
import { Image as ImageIcon, UserRound } from "lucide-react";
import { type FormEvent, useEffect, useState } from "react";

function ProfileForm({ name, onSave }: { name: string; onSave: (name: string) => Promise<void> }) {
    const [value, setValue] = useState(name);
    const [saving, setSaving] = useState(false);
    const [saved, setSaved] = useState(false);

    useEffect(() => {
        if (!saved) return;
        const timeout = window.setTimeout(() => setSaved(false), 2000);
        return () => window.clearTimeout(timeout);
    }, [saved]);

    const submit = async (e: FormEvent) => {
        e.preventDefault();
        const trimmed = value.trim();
        if (!trimmed) return;

        setSaving(true);
        setSaved(false);

        try {
            await onSave(trimmed);
            setSaved(true);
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
                <Input id="settings-name" className="field mt-2" value={value} onChange={(e) => setValue(e.target.value)} placeholder="Your name" autoComplete="name" />
            </div>

            <div className="flex items-center gap-3">
                <Button type="submit" disabled={saving || !value.trim()} className="bg-paper text-ink hover:bg-paper/90 rounded-full px-5 font-semibold">
                    {saving ? "Saving..." : "Save name"}
                </Button>
                {saved && (
                    <span role="status" className="text-accent-forest text-xs">
                        Saved
                    </span>
                )}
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
    const { currentUser, updateName } = useCurrentUser();

    return (
        <div className="page animate-rise">
            <PageIntro number="04" eyebrow="Settings" title="Made yours." description="Your name, your atmosphere, and a safe copy of everything you have written." />

            <div className="mt-10 grid gap-5 sm:mt-14 lg:mt-20 lg:grid-cols-2">
                <section className="panel animate-enter-delayed overflow-hidden p-5 sm:p-8">
                    {currentUser ? (
                        <ProfileForm key={currentUser.name ?? ""} name={currentUser.name ?? ""} onSave={updateName} />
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

                <section className="panel animate-enter-delayed overflow-hidden p-5 sm:p-8 lg:col-span-2">
                    <BackupPanel />
                </section>
            </div>
        </div>
    );
}
