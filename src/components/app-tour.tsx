"use client";

import { Button } from "@/components/ui/button";
import { JOURNAL_START_TOUR_EVENT, JOURNAL_TOUR_ACTION_EVENT } from "@/lib/journal";
import { createClient } from "@/lib/supabase/client";
import { cn } from "cn";
import { ArrowLeft, ArrowRight, BookOpenText, Flag, Home, Settings2, Sparkles, X } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

const TOUR_KEY = "journal:tour-completed-v1";

export function useTourAuth() {
    const [auth, setAuth] = useState({ ready: false, signedIn: false });

    useEffect(() => {
        let active = true;
        let authChanged = false;
        const supabase = createClient();
        const {
            data: { subscription },
        } = supabase.auth.onAuthStateChange((_event, session) => {
            authChanged = true;
            setAuth({ ready: true, signedIn: !!session?.user });
        });

        void supabase.auth.getSession().then(({ data: { session } }) => {
            if (active && !authChanged) setAuth({ ready: true, signedIn: !!session?.user });
        });

        return () => {
            active = false;
            subscription.unsubscribe();
        };
    }, []);

    return auth;
}

type TourStep = { href: string; title: string; description: string; icon: typeof Home; target?: string; advanceOn?: string };

const steps: TourStep[] = [
    {
        href: "/",
        title: "Let’s make your first page",
        description: "I’ll point out what to click as we go. You can add a real entry, goal, and milestone—or skip any part. Anything you save becomes part of your journal.",
        icon: Home,
    },
    {
        href: "/entry",
        title: "Give your entry a title",
        description: "Click the highlighted field and add a short title. It’s optional, so you can leave it blank and continue.",
        icon: BookOpenText,
        target: "tour-entry-title",
    },
    {
        href: "/entry",
        title: "Write a few words",
        description: "Click the highlighted space and write something you’d like to remember. This will save as a real entry, and you can edit it later.",
        icon: BookOpenText,
        target: "tour-entry-content",
    },
    {
        href: "/entry",
        title: "Keep your entry",
        description: "When you’re ready, click the highlighted button. Your entry is saved on this device and syncs to your cloud journal when you’re signed in.",
        icon: BookOpenText,
        target: "tour-entry-save",
        advanceOn: "entry-saved",
    },
    {
        href: "/goal",
        title: "Name something you’re moving toward",
        description: "Click the highlighted field to add a goal. It can be as small or ambitious as you like.",
        icon: Flag,
        target: "tour-goal-title",
    },
    {
        href: "/goal",
        title: "Add a little context",
        description: "If you like, write why this goal matters. This part is optional.",
        icon: Flag,
        target: "tour-goal-description",
    },
    {
        href: "/goal",
        title: "Set your goal",
        description: "Click here when you’re ready to save it. You can change or archive a goal later.",
        icon: Flag,
        target: "tour-goal-save",
        advanceOn: "goal-saved",
    },
    {
        href: "/accomplishment",
        title: "Choose a goal for your milestone",
        description: "Milestones connect to a goal. Choose the one you just made, or skip this step if you’d rather explore first.",
        icon: Sparkles,
        target: "tour-milestone-goal",
    },
    {
        href: "/accomplishment",
        title: "What happened?",
        description: "Add a small win or moment of progress. You can add more detail too, if you want.",
        icon: Sparkles,
        target: "tour-milestone-title",
    },
    {
        href: "/accomplishment",
        title: "Save your milestone",
        description: "Click the highlighted button to keep it with your goal. You can add milestones whenever progress happens.",
        icon: Sparkles,
        target: "tour-milestone-save",
        advanceOn: "milestone-saved",
    },
    {
        href: "/archive",
        title: "Find things you’ve archived",
        description: "When you archive an entry, goal, or milestone, it comes here. You can restore it later, or permanently delete it from the archive.",
        icon: BookOpenText,
        target: "tour-archive-intro",
    },
    {
        href: "/settings",
        title: "Make the space yours",
        description: "Change your name and background, manage cloud sync, download a backup, or replay this tour from Settings.",
        icon: Settings2,
        target: "tour-settings-profile",
    },
    {
        href: "/",
        title: "You’re ready to make it yours",
        description: "That’s the whole journal: memories, intentions, and the steps between. You can take this tour again from Settings whenever you need it.",
        icon: Sparkles,
    },
];

export default function AppTour() {
    const pathname = usePathname();
    const router = useRouter();
    const [open, setOpen] = useState(false);
    const [ready, setReady] = useState(false);
    const [stepIndex, setStepIndex] = useState(0);
    const { ready: authReady, signedIn } = useTourAuth();
    const [spotlight, setSpotlight] = useState<{ target: string; top: number; left: number; width: number; height: number } | null>(null);

    useEffect(() => {
        if (!authReady) return;
        const frame = window.requestAnimationFrame(() => {
            setReady(true);
            setOpen(signedIn && window.localStorage.getItem(TOUR_KEY) !== "true");
        });
        return () => window.cancelAnimationFrame(frame);
    }, [authReady, signedIn]);

    const step = steps[stepIndex];

    function goToStep(nextIndex: number) {
        const nextStep = steps[nextIndex];
        if (!nextStep) return;
        setStepIndex(nextIndex);
        if (pathname !== nextStep.href) router.push(nextStep.href);
    }

    function closeTour() {
        window.localStorage.setItem(TOUR_KEY, "true");
        setOpen(false);
    }

    const startTour = useCallback(() => {
        if (!signedIn) return;
        window.localStorage.removeItem(TOUR_KEY);
        setStepIndex(0);
        setOpen(true);
        if (pathname !== steps[0]?.href) router.push(steps[0]!.href);
    }, [pathname, router, signedIn]);

    useEffect(() => {
        window.addEventListener(JOURNAL_START_TOUR_EVENT, startTour);
        return () => window.removeEventListener(JOURNAL_START_TOUR_EVENT, startTour);
    }, [startTour]);

    useEffect(() => {
        if (!open || !step?.target || pathname !== step.href) return;
        const target = document.querySelector<HTMLElement>(`[data-tour-target="${step.target}"]`);
        if (!target) return;

        target.scrollIntoView({ behavior: "smooth", block: "center", inline: "nearest" });
        let frame = 0;
        const updateSpotlight = () => {
            window.cancelAnimationFrame(frame);
            frame = window.requestAnimationFrame(() => {
                const rect = target.getBoundingClientRect();
                setSpotlight({
                    target: step.target!,
                    top: rect.top - 7,
                    left: rect.left - 7,
                    width: rect.width + 14,
                    height: rect.height + 14,
                });
            });
        };
        const observer = new ResizeObserver(updateSpotlight);
        observer.observe(target);
        window.addEventListener("scroll", updateSpotlight, true);
        window.addEventListener("resize", updateSpotlight);
        updateSpotlight();
        return () => {
            window.cancelAnimationFrame(frame);
            observer.disconnect();
            window.removeEventListener("scroll", updateSpotlight, true);
            window.removeEventListener("resize", updateSpotlight);
        };
    }, [open, pathname, step?.href, step?.target]);

    useEffect(() => {
        const handleTourAction = (event: Event) => {
            const action = (event as CustomEvent<string>).detail;
            if (!step?.advanceOn || action !== step.advanceOn) return;
            const nextStep = steps[stepIndex + 1];
            if (!nextStep) return;
            setStepIndex(stepIndex + 1);
            if (pathname !== nextStep.href) router.push(nextStep.href);
        };
        window.addEventListener(JOURNAL_TOUR_ACTION_EVENT, handleTourAction);
        return () => window.removeEventListener(JOURNAL_TOUR_ACTION_EVENT, handleTourAction);
    }, [pathname, router, step, stepIndex]);

    const activeSpotlight = step?.target && spotlight?.target === step.target && pathname === step.href ? spotlight : null;

    return (
        <>
            {ready && signedIn && open && step && (
                <>
                    {activeSpotlight && (
                        <div
                            aria-hidden="true"
                            className="border-accent-clay pointer-events-none fixed z-40 rounded-2xl border-2 transition-[top,left,width,height] duration-200"
                            style={{ top: activeSpotlight.top, left: activeSpotlight.left, width: activeSpotlight.width, height: activeSpotlight.height, boxShadow: "0 0 0 100vmax rgb(4 8 9 / 72%)" }}
                        />
                    )}
                    <div className="pointer-events-none fixed inset-x-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-50 flex justify-center sm:inset-x-6 sm:bottom-6">
                        <section aria-label="Journal introduction" aria-live="polite" className="border-paper/15 bg-ink/95 text-paper pointer-events-auto w-full max-w-xl rounded-[24px] border p-5 shadow-2xl backdrop-blur-xl sm:p-6">
                            <div className="flex items-start gap-4">
                                <span className="border-paper/15 bg-paper/10 flex size-10 shrink-0 items-center justify-center rounded-full border">
                                    <step.icon className="size-4" />
                                </span>
                                <div className="min-w-0 flex-1">
                                    <div className="mb-2 flex items-center justify-between gap-3">
                                        <p className="text-paper-muted text-[10px] font-semibold tracking-[0.18em] uppercase">
                                            Let’s try it together · {stepIndex + 1} of {steps.length}
                                        </p>
                                        <button
                                            type="button"
                                            onClick={closeTour}
                                            aria-label="Close the tour"
                                            className="text-paper-muted hover:text-paper -mt-2 -mr-2 flex size-9 shrink-0 items-center justify-center rounded-full transition-colors"
                                        >
                                            <X className="size-4" />
                                        </button>
                                    </div>
                                    <h2 className="font-britney-bold text-xl leading-snug sm:text-2xl">{step.title}</h2>
                                    <p className="text-paper-muted mt-2 text-sm leading-relaxed">{step.description}</p>
                                </div>
                            </div>

                            <div className="mt-5 flex items-center justify-between gap-3">
                                <button type="button" onClick={closeTour} className="text-paper-muted hover:text-paper rounded-full px-2 py-2 text-xs font-medium transition-colors">
                                    Skip tour
                                </button>
                                <div className="flex items-center gap-3">
                                    <div className="hidden items-center gap-1.5 sm:flex" aria-hidden="true">
                                        {steps.map((item, index) => (
                                            <span key={item.href + item.title} className={cn("h-1.5 rounded-full transition-all", index === stepIndex ? "bg-accent-clay w-5" : "bg-paper/20 w-1.5")} />
                                        ))}
                                    </div>
                                    {stepIndex > 0 && (
                                        <Button type="button" variant="outline" size="sm" className="rounded-full" onClick={() => goToStep(stepIndex - 1)}>
                                            <ArrowLeft className="size-3.5" />
                                            Back
                                        </Button>
                                    )}
                                    {step.advanceOn ? (
                                        <Button type="button" variant="outline" size="sm" className="rounded-full" onClick={() => goToStep(stepIndex + 1)}>
                                            Skip this step
                                            <ArrowRight className="size-3.5" />
                                        </Button>
                                    ) : stepIndex < steps.length - 1 ? (
                                        <Button type="button" size="sm" className="bg-paper text-ink hover:bg-paper/90 rounded-full" onClick={() => goToStep(stepIndex + 1)}>
                                            Next
                                            <ArrowRight className="size-3.5" />
                                        </Button>
                                    ) : (
                                        <Button
                                            type="button"
                                            size="sm"
                                            className="bg-paper text-ink hover:bg-paper/90 rounded-full"
                                            onClick={() => {
                                                closeTour();
                                                router.push("/entry");
                                            }}
                                        >
                                            Start writing
                                            <ArrowRight className="size-3.5" />
                                        </Button>
                                    )}
                                </div>
                            </div>
                        </section>
                    </div>
                </>
            )}
        </>
    );
}
