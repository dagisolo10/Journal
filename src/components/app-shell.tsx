"use client";

import { useCurrentUser } from "@/hooks/custom/use-current-user";
import { cn } from "cn";
import { ArrowUpRight, BookOpenText, Flag, Sparkles } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { PropsWithChildren, useEffect, useRef, useState } from "react";
import { BackgroundProvider, BackgroundSwitcher } from "./bg-switch";

const navItems = [
    { href: "/entry", label: "Entries", index: "01", icon: BookOpenText },
    { href: "/goal", label: "Goals", index: "02", icon: Flag },
    { href: "/accomplishment", label: "Milestones", index: "03", icon: Sparkles },
];

function JournalMark() {
    return (
        <span aria-hidden className="border-ink/15 bg-paper/10 relative flex size-10 items-center justify-center rounded-full border">
            <span className="font-britney text-xl leading-none font-black">J</span>
        </span>
    );
}

function UserSwitcher() {
    const { users, currentUser, selectUser } = useCurrentUser();
    const [open, setOpen] = useState(false);

    const switcherRef = useRef<HTMLDivElement>(null);
    const triggerRef = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            const target = event.target as Node;

            if (!switcherRef.current?.contains(target) && !triggerRef.current?.contains(target)) {
                setOpen(false);
            }
        }

        document.addEventListener("mousedown", handleClickOutside);

        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, []);

    if (!currentUser) return null;

    return (
        <div className="relative">
            <button
                ref={triggerRef}
                type="button"
                aria-expanded={open}
                onClick={() => setOpen((value) => !value)}
                className="bg-ink flex size-8 items-center justify-center rounded-full border p-2 text-sm font-semibold tracking-wide transition-colors"
            >
                {currentUser.name?.slice(0, 1).toUpperCase()}
            </button>

            {open && (
                <>
                    <button type="button" aria-label="Close user switcher" className="fixed inset-0 z-40 cursor-default" onClick={() => setOpen(false)} />
                    <div className="border-ink/10 bg-ink absolute top-full right-0 z-50 mt-2 w-56 rounded-2xl border p-2 shadow-xl">
                        <p className="text-paper-muted px-3 pt-2 pb-3 text-[10px] font-semibold tracking-[0.2em] uppercase">Who is journaling?</p>
                        {users.map((user) => (
                            <button
                                key={user.id}
                                type="button"
                                onClick={() => {
                                    selectUser(user.id);
                                    setOpen(false);
                                }}
                                className={cn("hover:bg-muted/70 mb-2 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition-colors", user.id === currentUser.id && "bg-muted")}
                            >
                                <span className={cn("flex size-8 items-center justify-center rounded-full text-xs font-semibold", user.id === currentUser.id ? "bg-ink" : "bg-ink/10")}>{user.name?.slice(0, 1).toUpperCase()}</span>
                                <span className="flex-1 font-medium">{user.name}</span>
                                {user.id === currentUser.id && <span className="bg-accent-clay size-1.5 rounded-full" />}
                            </button>
                        ))}
                    </div>
                </>
            )}
        </div>
    );
}

export default function AppShell({ children }: PropsWithChildren) {
    const pathname = usePathname();

    return (
        <BackgroundProvider>
            <div className="relative z-10 flex min-h-screen flex-col">
                <header className="sticky top-0 z-30 bg-transparent backdrop-blur-sm transition-all duration-300">
                    <div className="mx-auto flex h-20 w-full max-w-350 items-center gap-6 px-5 sm:px-8 lg:px-14">
                        <Link href="/" className="flex items-center gap-3 no-underline">
                            <JournalMark />
                            <span className="font-britney-bold hidden text-lg leading-none tracking-tight sm:block">The Journal</span>
                        </Link>

                        <nav aria-label="Journal sections" className="ml-auto hidden items-center gap-6 md:flex">
                            {navItems.map(({ href, icon: Icon, label }) => (
                                <Link key={href} href={href} className={cn("group flex items-center gap-2 text-xs font-semibold tracking-wide transition-all", pathname === href ? "" : "text-paper-muted hover:bg-paper/10 hover:text-paper")}>
                                    <Icon className="size-3.5" strokeWidth={1.8} />
                                    {label}
                                </Link>
                            ))}
                        </nav>

                        <div className="ml-auto flex items-center gap-2 md:ml-0">
                            <Link href="/entry" className="md:hidden" aria-label="New entry">
                                <span className="border-ink/10 bg-paper/60 flex size-9 items-center justify-center rounded-full border">
                                    <BookOpenText className="size-4" />
                                </span>
                            </Link>
                            <UserSwitcher />
                            <BackgroundSwitcher />
                        </div>
                    </div>

                    <nav aria-label="Journal sections" className="border-ink/5 border-t px-5 py-2 md:hidden">
                        <div className="mx-auto flex max-w-350 items-center justify-between">
                            {navItems.map(({ href, label }) => (
                                <Link key={href} href={href} className={cn("rounded-full px-3 py-1.5 text-[11px] font-semibold tracking-wide transition-colors", pathname === href ? "bg-ink" : "text-paper-muted")}>
                                    {label}
                                </Link>
                            ))}
                        </div>
                    </nav>
                </header>

                <main className="flex-1">{children}</main>

                <footer className="relative z-10 mx-auto w-full max-w-350 px-5 pt-8 pb-10 sm:px-8 lg:px-14">
                    <div className="border-ink/10 text-paper-muted flex flex-col gap-3 border-t pt-6 text-xs sm:flex-row sm:items-center sm:justify-between">
                        <p className="text-paper-muted text-sm">
                            <span className="font-britney-bold text-lg">The Journal</span> — made for two, kept for always.
                        </p>
                        <p className="flex items-center gap-1.5">
                            Written locally, kept private <ArrowUpRight className="size-3" />
                        </p>
                    </div>
                </footer>
            </div>
        </BackgroundProvider>
    );
}
