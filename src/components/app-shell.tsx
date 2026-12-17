"use client";

import AppTour, { useTourAuth } from "@/components/app-tour";
import { JOURNAL_START_TOUR_EVENT } from "@/lib/journal";
import { cn } from "cn";
import { Archive, BookOpenText, Flag, HelpCircle, Menu, Settings2, Sparkles, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { type PropsWithChildren, useEffect, useState } from "react";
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
    const [menuOpen, setMenuOpen] = useState(false);
    const { ready: authReady, signedIn } = useTourAuth();

    useEffect(() => {
        if (!menuOpen) return;

        const closeOnEscape = (event: KeyboardEvent) => {
            if (event.key === "Escape") setMenuOpen(false);
        };

        window.addEventListener("keydown", closeOnEscape);
        return () => window.removeEventListener("keydown", closeOnEscape);
    }, [menuOpen]);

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
                            <button
                                type="button"
                                aria-expanded={menuOpen}
                                aria-controls="mobile-journal-nav"
                                onClick={() => setMenuOpen((open) => !open)}
                                aria-label={menuOpen ? "Close navigation" : "Open navigation"}
                                className="border-paper/15 bg-ink/60 hover:bg-paper/10 flex size-10 items-center justify-center rounded-full border transition-colors active:scale-[0.98]"
                            >
                                {menuOpen ? <X className="size-4" /> : <Menu className="size-4" />}
                            </button>
                        </div>
                    </div>

                    <div
                        id="mobile-journal-nav"
                        className={cn(
                            "border-paper/10 bg-ink/95 absolute inset-x-0 top-full origin-top overflow-hidden border-b shadow-2xl backdrop-blur-xl transition-[max-height,opacity,transform] duration-300 ease-out md:hidden",
                            menuOpen ? "max-h-[70vh] translate-y-0 opacity-100" : "pointer-events-none max-h-0 -translate-y-2 opacity-0",
                        )}
                    >
                        <nav aria-label="Journal sections" aria-hidden={!menuOpen}>
                            <ul className="mx-auto flex max-w-350 flex-col gap-1 px-4 py-3 sm:px-8 lg:px-14">
                                {navItems.map(({ href, label, index, icon: Icon }, itemIndex) => (
                                    <li key={href}>
                                        <Link
                                            href={href}
                                            tabIndex={menuOpen ? 0 : -1}
                                            style={{ transitionDelay: menuOpen ? `${itemIndex * 35}ms` : "0ms" }}
                                            onClick={() => setMenuOpen(false)}
                                            className={cn(
                                                "flex min-h-12 items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-semibold tracking-wide transition-all duration-200",
                                                menuOpen ? "translate-y-0 opacity-100" : "-translate-y-1 opacity-0",
                                                pathname === href ? "bg-paper/10 text-paper" : "text-paper-muted hover:bg-paper/5 hover:text-paper",
                                            )}
                                        >
                                            <span className="border-paper/15 bg-paper/10 flex size-8 shrink-0 items-center justify-center rounded-full border">
                                                <Icon className="size-4" strokeWidth={1.8} />
                                            </span>
                                            <span className="flex-1">{label}</span>
                                            <span className="text-paper-muted/60 text-[10px] tracking-[0.2em]">{index}</span>
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </nav>
                    </div>
                </header>

                <main className="flex-1">{children}</main>

                <footer className="relative z-10 mx-auto w-full max-w-350 px-4 pt-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:px-8 sm:pt-8 sm:pb-10 lg:px-14">
                    <div className="border-paper/10 text-paper-muted flex flex-col gap-3 border-t pt-5 text-xs sm:flex-row sm:items-center sm:justify-between sm:pt-6">
                        <p className="text-paper-muted text-sm leading-relaxed">
                            <span className="font-britney-bold text-lg">The Journal</span> — made for two, kept for always.
                        </p>
                        {authReady && signedIn && (
                            <button type="button" onClick={() => window.dispatchEvent(new Event(JOURNAL_START_TOUR_EVENT))} className="text-paper-muted hover:text-paper inline-flex min-h-10 items-center gap-2 rounded-full px-3 text-xs font-medium transition-colors" aria-label="Take a tour of the journal">
                                <HelpCircle className="size-4" />
                                Take the tour
                            </button>
                        )}
                    </div>
                </footer>
                <AppTour />
            </div>
        </BackgroundProvider>
    );
}
