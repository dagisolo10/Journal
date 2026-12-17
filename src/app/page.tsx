"use client";
import EmptyState from "@/components/empty-state";
import { HomeListSkeleton } from "@/components/loading-skeletons";
import { useCurrentUser } from "@/hooks/custom/use-current-user";
import { dexie } from "@/lib/dexie/dexie";
import { createClient } from "@/lib/supabase/client";
import { showToast } from "@/lib/feedback";
import { User } from "@supabase/supabase-js";
import { cn } from "cn";
import { format } from "date-fns";
import { useLiveQuery } from "dexie-react-hooks";
import { ArrowUpRight, BookOpenText, Flag, Sparkles } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

export default function Home() {
    const supabase = createClient();
    const [user, setUser] = useState<User | null>(null);

    const { currentUser } = useCurrentUser();

    const entries = useLiveQuery(() => dexie.entry.toArray());
    const goals = useLiveQuery(() => dexie.goal.toArray());
    const accomplishments = useLiveQuery(() => dexie.accomplishment.toArray());
    const isLoading = entries === undefined || goals === undefined || accomplishments === undefined;
    const ownEntries = (entries || []).filter((entry) => entry.userId === currentUser?.id && !entry.deletedAt).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    const ownGoals = (goals || []).filter((goal) => goal.userId === currentUser?.id && !goal.deletedAt);

    const ownAccomplishments = (accomplishments || []).filter((item) => item.userId === currentUser?.id && !item.deletedAt);

    const sections = [
        { href: "/entry", number: "01", title: "Entries", subtitle: "Pages & passages", description: "The stories, thoughts and small details of your days.", icon: BookOpenText, count: ownEntries.length },
        { href: "/goal", number: "02", title: "Goals", subtitle: "Things becoming real", description: "Intentions you are quietly moving toward.", icon: Flag, count: ownGoals.length },
        { href: "/accomplishment", number: "03", title: "Milestones", subtitle: "Proof of movement", description: "Every step forward, collected in one place.", icon: Sparkles, count: ownAccomplishments.length },
    ];

    async function handleGoogleSignIn() {
        try {
            const redirectTo = `${window.location.origin}/auth/callback`;
            const { error } = await supabase.auth.signInWithOAuth({
                provider: "google",
                options: { redirectTo },
            });
            if (error) throw error;
        } catch (error) {
            console.error("Google sign-in failed:", error);
            showToast("Could not start Google sign-in", "Check your connection and try again.", "error");
        }
    }

    useEffect(() => {
        async function checkUser() {
            const data = await supabase.auth.getUser();
            setUser(data.data.user);
        }

        void checkUser();
    }, [supabase]);

    return (
        <div className="page animate-rise">
            <section className="animate-enter grid gap-10 lg:min-h-[52vh] lg:grid-cols-[1.4fr_0.6fr] lg:items-center lg:gap-12">
                <div>
                    <div className="mb-6 flex items-center gap-4 sm:mb-8">
                        <span className="font-britney text-accent-clay text-sm font-black">✦</span> <span className="editorial-kicker text-paper-muted">{currentUser?.name ? `A journal for ${currentUser.name}` : "A private journal"}</span>
                    </div>
                    <h1 className="font-britney text-[clamp(3rem,14vw,9rem)] leading-[0.86] font-black tracking-[-0.045em] text-balance">
                        Keep what <br /> matters.
                    </h1>
                    <p className="text-paper-muted mt-6 max-w-lg text-base leading-relaxed font-light sm:mt-8 sm:text-lg">
                        A small, private space for the things you want to remember — the goals you are chasing, the steps you have taken, and the words in between.
                    </p>

                    <div className="flex items-center gap-4">
                        <Link href="/entry" className="bg-ink/50 group mt-8 inline-flex min-h-11 items-center gap-3 rounded-full border px-6 py-3 text-sm font-semibold transition-all hover:shadow-lg active:scale-[0.99] sm:mt-10">
                            Write something <ArrowUpRight className="group-hover:text-paper text-paper-muted size-4 transition-transform group-hover:translate-x-1 group-hover:-translate-y-1" />
                        </Link>
                        {!user && (
                            <button
                                onClick={handleGoogleSignIn}
                                className="bg-paper group text-ink mt-8 inline-flex min-h-11 items-center gap-3 rounded-full border px-6 py-3 text-sm font-semibold transition-all hover:shadow-lg active:scale-[0.99] sm:mt-10"
                            >
                                Sign in <ArrowUpRight className="size-4 transition-transform group-hover:translate-x-1 group-hover:-translate-y-1" />
                            </button>
                        )}
                    </div>
                </div>
                <div className="animate-enter-delayed lg:justify-self-end">
                    <div className="bg-ink/45 border-paper/15 relative w-full max-w-sm rounded-[28px] border p-6 backdrop-blur-xl sm:rounded-[32px] sm:p-8">
                        <span aria-hidden className="font-britney-black absolute -top-7 -left-2 text-[7rem] leading-none font-black select-none sm:-top-9 sm:-left-4 sm:text-[10rem]">
                            “
                        </span>
                        <p className="font-britney-medium relative text-2xl leading-snug sm:text-3xl">The days will pass either way. At least leave a trace.</p>
                        <div className="border-paper/10 mt-8 flex items-center gap-3 border-t pt-5">
                            <span className="bg-paper/15 h-px flex-1" /> <span className="text-paper-muted text-[10px] font-medium tracking-[0.2em] uppercase">Today&apos;s reminder</span>
                        </div>
                    </div>
                </div>
            </section>

            <section className="mt-16 sm:mt-24 lg:mt-32">
                <div className="mb-5 flex items-end justify-between gap-4 px-1 sm:mb-6">
                    <div>
                        <p className="editorial-kicker text-paper-muted">The three rooms</p> <h2 className="font-britney-bold mt-2 text-2xl tracking-tight sm:text-4xl">Find your way in</h2>
                    </div>
                    <span className="hidden text-xs sm:block">Choose where to begin</span>
                </div>
                <div className="grid gap-4 md:grid-cols-3">
                    {sections.map((section, index) => (
                        <Link
                            key={section.href}
                            href={section.href}
                            style={{ animationDelay: `${index * 80}ms` }}
                            className="group animate-rise bg-ink/75 hover:bg-ink/90 border-paper/12 hover:border-paper/30 relative flex min-h-52 flex-col justify-between overflow-hidden rounded-[24px] border p-6 backdrop-blur-md transition-all duration-300 active:scale-[0.995] sm:min-h-64 sm:rounded-[26px] sm:p-7 sm:hover:-translate-y-1"
                        >
                            <div className="flex items-start justify-between">
                                <span className="font-britney-black text-accent-clay text-xl">{section.number}</span> <section.icon className="group-hover:text-accent-clay text-paper-muted size-5 transition-colors" strokeWidth={1.6} />
                            </div>
                            <div>
                                <p className="text-paper-muted text-[10px] font-semibold tracking-[0.22em] uppercase">{section.subtitle}</p> <h3 className="font-britney-bold mt-2 text-3xl tracking-tight">{section.title}</h3>
                                <p className="text-paper-muted mt-2 text-sm leading-relaxed">{section.description}</p>
                            </div>
                            <div className="border-paper/10 mt-6 flex items-center justify-between border-t pt-4">
                                <span className="text-paper-muted text-xs">{section.count.toString().padStart(2, "0")} kept</span>
                                <ArrowUpRight className="group-hover:text-paper text-paper-muted size-4 transition-transform group-hover:translate-x-1 group-hover:-translate-y-1" />
                            </div>
                        </Link>
                    ))}
                </div>
            </section>
            <section className="mt-14 grid gap-4 sm:mt-20 md:grid-cols-[1.2fr_0.8fr]">
                <div className="bg-ink/50 border-paper/12 rounded-[24px] border p-5 backdrop-blur-md sm:rounded-[26px] sm:p-9">
                    <div className="mb-6 flex items-baseline justify-between gap-4">
                        <h2 className="font-britney-bold text-2xl tracking-tight sm:text-3xl">Recently written</h2>
                        <Link href="/entry" className="hover:text-paper text-paper-muted text-xs font-semibold tracking-wide transition-colors">
                            All entries →
                        </Link>
                    </div>
                    {isLoading ? (
                        <HomeListSkeleton rows={3} />
                    ) : ownEntries.length ? (
                        <ul className="space-y-4">
                            {ownEntries.slice(0, 3).map((entry) => (
                                <li key={entry.id} className="border-paper/10 flex items-center gap-4 border-t pt-4 first:border-0 first:pt-0">
                                    <span className="text-paper-muted w-20 shrink-0 text-[10px] tracking-[0.14em] uppercase sm:w-24">{format(new Date(entry.createdAt), "MMM d, yyyy")}</span>
                                    <span className="min-w-0 flex-1 truncate text-sm">{entry.title || "Untitled entry"}</span> <ArrowUpRight className="text-paper-muted size-3.5 shrink-0" />
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <EmptyState className="py-8!" icon={<BookOpenText className="size-5" />} title="No pages yet" description="Your first entry is one sentence away." />
                    )}
                </div>
                <div className="bg-ink/50 border-paper/12 rounded-[24px] border p-5 backdrop-blur-md sm:rounded-[26px] sm:p-9">
                    <div className="mb-6 flex items-baseline justify-between gap-4">
                        <h2 className="font-britney-bold text-2xl tracking-tight sm:text-3xl">Right now</h2>
                        <Link href="/goal" className="hover:text-paper text-paper-muted text-xs font-semibold tracking-wide transition-colors">
                            All goals →
                        </Link>
                    </div>
                    {isLoading ? (
                        <HomeListSkeleton rows={3} />
                    ) : ownGoals.length ? (
                        <ul className="space-y-4">
                            {ownGoals.slice(0, 3).map((goal) => (
                                <li key={goal.id} className="border-paper/10 flex items-center gap-3 border-t pt-4 first:border-0 first:pt-0">
                                    <span className={cn("size-2 shrink-0 rounded-full", goal.accomplishedAt ? "bg-accent-forest" : "bg-accent-clay")} />
                                    <span className={cn("min-w-0 flex-1 truncate text-sm", goal.accomplishedAt && "text-paper-muted line-through")}>{goal.title}</span>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <EmptyState className="py-8!" icon={<Flag className="size-5" />} title="No goals set" description="When something calls to you, give it a name here." />
                    )}
                </div>
            </section>
        </div>
    );
}
