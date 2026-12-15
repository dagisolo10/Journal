"use client";

import { useCurrentUser } from "@/hooks/custom/use-current-user";
import { cn } from "cn";
import { BookOpenText, Flag, Sparkles } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { FormEvent, PropsWithChildren, useEffect, useState } from "react";
import { BackgroundProvider, BackgroundSwitcher } from "./bg-switch";
import { Button } from "./ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "./ui/dialog";
import { Input } from "./ui/input";
import { Label } from "./ui/label";

const navItems = [
    { href: "/entry", label: "Entries", index: "01", icon: BookOpenText },
    { href: "/goal", label: "Goals", index: "02", icon: Flag },
    { href: "/accomplishment", label: "Milestones", index: "03", icon: Sparkles },
];

function JournalMark() {
    return (
        <span aria-hidden className="border-paper/15 bg-paper/10 relative flex size-10 items-center justify-center rounded-full border">
            <span className="font-britney text-xl leading-none font-black">J</span>
        </span>
    );
}

function ProfileDialog() {
    const { currentUser, updateName } = useCurrentUser();
    const [open, setOpen] = useState(false);
    const [name, setName] = useState("");

    useEffect(() => {
        if (open) setName(currentUser?.name ?? "");
    }, [open, currentUser?.name]);

    if (!currentUser) return null;

    const submit = async (e: FormEvent) => {
        e.preventDefault();
        const trimmed = name.trim();
        if (!trimmed) return;
        await updateName(trimmed);
        setOpen(false);
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger
                render={
                    <button type="button" aria-label="Open profile" className="bg-ink/60 hover:bg-ink/80 border-paper/15 flex size-9 items-center justify-center rounded-full border text-sm font-semibold tracking-wide transition-colors" />
                }
            >
                {currentUser.name?.slice(0, 1).toUpperCase()}
            </DialogTrigger>
            <DialogContent className="bg-ink border-paper/15">
                <DialogHeader>
                    <DialogTitle>Your name</DialogTitle>
                    <DialogDescription className="text-paper-muted">This is the name shown around your journal.</DialogDescription>
                </DialogHeader>
                <form onSubmit={submit} className="space-y-5">
                    <div>
                        <Label htmlFor="profile-name" className="field-label">
                            Name
                        </Label>
                        <Input id="profile-name" className="field" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" autoFocus />
                    </div>
                    <DialogFooter>
                        <Button type="button" variant="ghost" onClick={() => setOpen(false)} className="text-paper-muted hover:text-paper rounded-full">
                            Cancel
                        </Button>
                        <Button type="submit" disabled={!name.trim()} className="bg-paper text-ink hover:bg-paper/90 rounded-full px-5 font-semibold">
                            Save
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

export default function AppShell({ children }: PropsWithChildren) {
    const pathname = usePathname();

    return (
        <BackgroundProvider>
            <div className="relative z-10 flex min-h-screen flex-col">
                <header className="border-paper/10 supports-backdrop-filter:bg-ink/25 sticky top-0 z-30 border-b bg-transparent backdrop-blur-md transition-all duration-300">
                    <div className="mx-auto flex min-h-16 w-full max-w-350 items-center gap-3 px-4 pt-[env(safe-area-inset-top)] sm:min-h-20 sm:gap-6 sm:px-8 lg:px-14">
                        <Link href="/" className="flex min-w-0 items-center gap-3 no-underline">
                            <JournalMark />
                            <span className="font-britney-bold hidden text-lg leading-none tracking-tight sm:block">The Journal</span>
                        </Link>

                        <nav aria-label="Journal sections" className="ml-auto hidden items-center gap-6 md:flex">
                            {navItems.map(({ href, icon: Icon, label }) => (
                                <Link
                                    key={href}
                                    href={href}
                                    className={cn(
                                        "group flex items-center gap-2 rounded-full px-2 py-2 text-xs font-semibold tracking-wide transition-all",
                                        pathname === href ? "text-paper" : "text-paper-muted hover:bg-paper/10 hover:text-paper",
                                    )}
                                >
                                    <Icon className="size-3.5" strokeWidth={1.8} />
                                    {label}
                                </Link>
                            ))}
                        </nav>

                        <div className="ml-auto flex items-center gap-1.5 sm:gap-2 md:ml-0">
                            <Link href="/entry" className="md:hidden" aria-label="New entry">
                                <span className="border-paper/15 bg-ink/60 hover:bg-paper/10 flex size-10 items-center justify-center rounded-full border transition-colors active:scale-[0.98]">
                                    <BookOpenText className="size-4" />
                                </span>
                            </Link>
                            <ProfileDialog />
                            <BackgroundSwitcher />
                        </div>
                    </div>

                    <nav aria-label="Journal sections" className="border-paper/10 border-t px-3 py-2 md:hidden">
                        <div className="mx-auto grid max-w-350 grid-cols-3 gap-2">
                            {navItems.map(({ href, label, icon: Icon }) => (
                                <Link
                                    key={href}
                                    href={href}
                                    className={cn(
                                        "flex min-h-10 items-center justify-center gap-2 rounded-full px-3 py-2 text-[11px] font-semibold tracking-wide transition-colors",
                                        pathname === href ? "bg-paper/10 text-paper" : "text-paper-muted hover:bg-paper/5 hover:text-paper",
                                    )}
                                >
                                    <Icon className="size-3.5 shrink-0" strokeWidth={1.8} />
                                    <span className="truncate">{label}</span>
                                </Link>
                            ))}
                        </div>
                    </nav>
                </header>

                <main className="flex-1">{children}</main>

                <footer className="relative z-10 mx-auto w-full max-w-350 px-4 pt-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:px-8 sm:pt-8 sm:pb-10 lg:px-14">
                    <div className="border-paper/10 text-paper-muted flex flex-col gap-3 border-t pt-5 text-xs sm:flex-row sm:items-center sm:justify-between sm:pt-6">
                        <p className="text-paper-muted text-sm leading-relaxed">
                            <span className="font-britney-bold text-lg">The Journal</span> — made for two, kept for always.
                        </p>
                    </div>
                </footer>
            </div>
        </BackgroundProvider>
    );
}
