"use client";

import { cn } from "cn";
import { Archive, BookOpenText, Flag, Settings2, Sparkles } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { PropsWithChildren } from "react";
import { BackgroundProvider } from "./bg-switch";

const navItems = [
    { href: "/entry", label: "Entries", index: "01", icon: BookOpenText },
    { href: "/goal", label: "Goals", index: "02", icon: Flag },
    { href: "/accomplishment", label: "Milestones", index: "03", icon: Sparkles },
    { href: "/settings", label: "Settings", index: "04", icon: Settings2 },
    { href: "/archive", label: "Archive", index: "05", icon: Archive },
];

function JournalMark() {
    return (
        <span aria-hidden className="border-paper/15 bg-paper/10 relative flex size-10 items-center justify-center rounded-full border">
            <span className="font-britney text-xl leading-none font-black">J</span>
        </span>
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

                        <div className="ml-auto flex items-center md:hidden">
                            <Link href="/entry" aria-label="New entry">
                                <span className="border-paper/15 bg-ink/60 hover:bg-paper/10 flex size-10 items-center justify-center rounded-full border transition-colors active:scale-[0.98]">
                                    <BookOpenText className="size-4" />
                                </span>
                            </Link>
                        </div>
                    </div>

                    <nav aria-label="Journal sections" className="border-paper/10 border-t px-2 py-2 md:hidden">
                        <div className="mx-auto grid max-w-350 grid-cols-5 gap-1">
                            {navItems.map(({ href, label, icon: Icon }) => (
                                <Link
                                    key={href}
                                    href={href}
                                    className={cn(
                                        "flex min-h-10 items-center justify-center gap-1.5 rounded-full px-2 py-2 text-[10px] font-semibold tracking-wide transition-colors",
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
